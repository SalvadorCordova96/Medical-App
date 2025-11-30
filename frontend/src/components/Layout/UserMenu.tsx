import React, { useState, useRef, useEffect } from 'react';
import { Settings, LogOut, Sun, Moon, ChevronDown } from 'lucide-react';
import Button from '../UI/Button';

interface UserMenuProps {
    username: string;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    onOpenSettings: () => void;
    onLogout: () => void;
}

/**
 * UserMenu - Menú desplegable del usuario
 * 
 * Contiene opciones de:
 * - Configuraciones
 * - Salir (Logout)
 * - Modo Claro/Oscuro
 */
export const UserMenu: React.FC<UserMenuProps> = ({
    username,
    theme,
    onToggleTheme,
    onOpenSettings,
    onLogout
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Cerrar menú al hacer click fuera
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="relative" ref={menuRef}>
            {/* Botón de usuario */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center space-x-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
            >
                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">
                        {username.charAt(0).toUpperCase()}
                    </span>
                </div>
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                    {username}
                </span>
                <ChevronDown
                    size={16}
                    className={`text-blue-600 dark:text-blue-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {/* Menú desplegable */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
                    {/* Configuraciones */}
                    <button
                        onClick={() => {
                            onOpenSettings();
                            setIsOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left flex items-center space-x-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <Settings size={16} className="text-gray-600 dark:text-gray-400" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Configuraciones</span>
                    </button>

                    {/* Separador */}
                    <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />

                    {/* Modo Claro/Oscuro */}
                    <button
                        onClick={() => {
                            onToggleTheme();
                            setIsOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left flex items-center space-x-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        {theme === 'light' ? (
                            <>
                                <Moon size={16} className="text-gray-600 dark:text-gray-400" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">Modo Oscuro</span>
                            </>
                        ) : (
                            <>
                                <Sun size={16} className="text-gray-600 dark:text-gray-400" />
                                <span className="text-sm text-gray-700 dark:text-gray-300">Modo Claro</span>
                            </>
                        )}
                    </button>

                    {/* Separador */}
                    <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />

                    {/* Salir */}
                    <button
                        onClick={() => {
                            onLogout();
                            setIsOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left flex items-center space-x-3 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                        <LogOut size={16} className="text-red-600 dark:text-red-400" />
                        <span className="text-sm text-red-600 dark:text-red-400">Salir</span>
                    </button>
                </div>
            )}
        </div>
    );
};
