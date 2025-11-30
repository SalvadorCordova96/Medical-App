/**
 * Utilidad para capturar logs del frontend y enviarlos al backend.
 * Esto permite generar reportes de sesión unificados.
 */

// Tipos de log
type LogLevel = 'INFO' | 'WARN' | 'ERROR';

// Configuración
const BACKEND_LOG_URL = 'http://localhost:8000/api/logs';

/**
 * Envía un log al backend
 */
const sendLogToBackend = async (level: LogLevel, message: string, details?: any) => {
    try {
        const payload = {
            timestamp: new Date().toISOString(),
            source: 'FRONTEND',
            level,
            message,
            details
        };

        // Usar fetch con keepalive para asegurar envío al cerrar pestaña
        await fetch(BACKEND_LOG_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            keepalive: true
        });
    } catch (e) {
        // Fallar silenciosamente para no romper la app
    }
};

/**
 * Inicializa el interceptor de consola
 */
export const initSessionLogger = () => {
    // Guardar referencias originales
    const originalConsoleLog = console.log;
    const originalConsoleWarn = console.warn;
    const originalConsoleError = console.error;

    // Sobrescribir console.log
    console.log = (...args: any[]) => {
        originalConsoleLog(...args);
        // Convertir argumentos a string para el log
        const message = args.map(arg =>
            typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ');
        sendLogToBackend('INFO', message);
    };

    // Sobrescribir console.warn
    console.warn = (...args: any[]) => {
        originalConsoleWarn(...args);
        const message = args.map(arg =>
            typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ');
        sendLogToBackend('WARN', message);
    };

    // Sobrescribir console.error
    console.error = (...args: any[]) => {
        originalConsoleError(...args);
        const message = args.map(arg =>
            typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ');
        sendLogToBackend('ERROR', message);
    };

    // Capturar errores globales no controlados
    window.addEventListener('error', (event) => {
        sendLogToBackend('ERROR', `Uncaught Exception: ${event.message}`, {
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error ? String(event.error) : undefined
        });
    });

    // Capturar promesas rechazadas no controladas
    window.addEventListener('unhandledrejection', (event) => {
        sendLogToBackend('ERROR', `Unhandled Rejection: ${event.reason}`);
    });

    console.log('📊 Session Logger inicializado');
};
