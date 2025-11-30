import sys
import os
import datetime
import json
import logging
from pathlib import Path
from typing import List, Dict, Any

class SessionLogger:
    """
    Captura logs del backend (stdout/stderr) y frontend (vía API) 
    para generar un reporte HTML unificado al finalizar la sesión.
    """
    
    def __init__(self, reports_dir: str = "reports"):
        self.reports_dir = Path(reports_dir)
        self.reports_dir.mkdir(exist_ok=True)
        
        self.logs: List[Dict[str, Any]] = []
        self.start_time = datetime.datetime.now()
        self.session_id = self.start_time.strftime("%Y-%m-%d_%H-%M-%S")
        
        # Guardar referencias originales a stdout/stderr
        self.original_stdout = sys.stdout
        self.original_stderr = sys.stderr
        
        # Estado de captura
        self.capturing = False

    def start_capture(self):
        """Inicia la captura de stdout y stderr"""
        if self.capturing:
            return

        class StreamInterceptor:
            def __init__(self, original_stream, logger_instance, stream_type):
                self.original_stream = original_stream
                self.logger = logger_instance
                self.type = stream_type

            def write(self, message):
                # Escribir en el stream original para que se vea en consola
                self.original_stream.write(message)
                # Guardar en nuestro log si no es solo whitespace
                if message.strip():
                    self.logger.add_backend_log(message, self.type)

            def flush(self):
                self.original_stream.flush()

        sys.stdout = StreamInterceptor(self.original_stdout, self, "stdout")
        sys.stderr = StreamInterceptor(self.original_stderr, self, "stderr")
        self.capturing = True
        self.add_system_log(f"Session Capture Started: {self.session_id}")

    def stop_capture(self):
        """Detiene la captura y restaura los streams originales"""
        if not self.capturing:
            return
            
        sys.stdout = self.original_stdout
        sys.stderr = self.original_stderr
        self.capturing = False
        self.add_system_log("Session Capture Stopped")

    def add_backend_log(self, message: str, stream_type: str):
        """Agrega un log del backend"""
        # Intentar detectar nivel de log basado en palabras clave si es stdout
        level = "INFO"
        if "ERROR" in message.upper() or stream_type == "stderr":
            level = "ERROR"
        elif "WARNING" in message.upper():
            level = "WARNING"
            
        self.logs.append({
            "timestamp": datetime.datetime.now().isoformat(),
            "source": "BACKEND",
            "type": stream_type, # stdout / stderr
            "level": level,
            "message": message.strip()
        })

    def add_frontend_log(self, log_data: Dict[str, Any]):
        """Agrega un log recibido del frontend"""
        self.logs.append({
            "timestamp": log_data.get("timestamp", datetime.datetime.now().isoformat()),
            "source": "FRONTEND",
            "type": "console",
            "level": log_data.get("level", "INFO").upper(),
            "message": log_data.get("message", ""),
            "details": log_data.get("details", None)
        })

    def add_system_log(self, message: str):
        """Agrega un log del sistema (interno del logger)"""
        self.logs.append({
            "timestamp": datetime.datetime.now().isoformat(),
            "source": "SYSTEM",
            "type": "info",
            "level": "SYSTEM",
            "message": message
        })

    def generate_html_report(self):
        """Genera el archivo HTML con todos los logs capturados"""
        filename = f"session_{self.session_id}.html"
        filepath = self.reports_dir / filename
        
        # Ordenar logs por timestamp
        sorted_logs = sorted(self.logs, key=lambda x: x["timestamp"])
        
        html_content = self._build_html(sorted_logs)
        
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(html_content)
            
        return str(filepath)

    def _build_html(self, logs):
        """Construye el contenido HTML"""
        
        # Estilos CSS
        css = """
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #1e1e1e; color: #d4d4d4; margin: 0; padding: 20px; }
            h1 { color: #569cd6; border-bottom: 1px solid #333; padding-bottom: 10px; }
            .header-info { background: #252526; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .log-container { background: #1e1e1e; border: 1px solid #333; border-radius: 5px; overflow: hidden; }
            .log-entry { padding: 8px 15px; border-bottom: 1px solid #2d2d2d; font-family: 'Consolas', 'Courier New', monospace; font-size: 14px; display: flex; align-items: flex-start; }
            .log-entry:hover { background-color: #2a2d2e; }
            .timestamp { color: #858585; min-width: 180px; margin-right: 15px; }
            .source { font-weight: bold; min-width: 100px; margin-right: 15px; text-align: center; border-radius: 3px; padding: 2px 5px; }
            .source.BACKEND { background-color: #0e639c; color: white; }
            .source.FRONTEND { background-color: #c586c0; color: white; }
            .source.SYSTEM { background-color: #4d4d4d; color: white; }
            .level { font-weight: bold; min-width: 80px; margin-right: 15px; }
            .level.INFO { color: #4ec9b0; }
            .level.WARNING { color: #ce9178; }
            .level.ERROR { color: #f44747; }
            .level.SYSTEM { color: #dcdcaa; }
            .message { white-space: pre-wrap; word-break: break-all; flex-grow: 1; }
            .details { display: block; margin-top: 5px; background: #2d2d2d; padding: 10px; border-radius: 3px; color: #9cdcfe; font-size: 12px; }
        </style>
        """
        
        # Contenido
        rows = ""
        for log in logs:
            details_html = ""
            if log.get("details"):
                details_html = f"<div class='details'>{json.dumps(log['details'], indent=2)}</div>"
                
            rows += f"""
            <div class="log-entry">
                <span class="timestamp">{log['timestamp']}</span>
                <span class="source {log['source']}">{log['source']}</span>
                <span class="level {log['level']}">{log['level']}</span>
                <div class="message">
                    {log['message']}
                    {details_html}
                </div>
            </div>
            """
            
        html = f"""
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Session Report - {self.session_id}</title>
            {css}
        </head>
        <body>
            <h1>📊 Session Report</h1>
            <div class="header-info">
                <p><strong>Session ID:</strong> {self.session_id}</p>
                <p><strong>Start Time:</strong> {self.start_time}</p>
                <p><strong>Total Logs:</strong> {len(logs)}</p>
            </div>
            <div class="log-container">
                {rows}
            </div>
        </body>
        </html>
        """
        return html

# Instancia global
session_logger = SessionLogger(reports_dir=os.path.join(os.getcwd(), "reports"))
