// Hook personalizado para manejo de tema (modo oscuro/claro)
import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

type Theme = 'light' | 'dark';
type ThemePreference = Theme | 'system';

interface ThemeContextType {
  theme: Theme;
  themePreference: ThemePreference;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setThemePreference: (preference: ThemePreference) => void;
  getSystemTheme: () => Theme;
  applyTheme: (theme: Theme) => void;
}

export const useTheme = (): ThemeContextType => {
  // Estado del tema actual (light/dark)
  const [theme, setThemeState] = useState<Theme>('light');
  
  // Preferencias del usuario (light/dark/system)
  const [themePreference, setThemePreferenceState] = useLocalStorage<ThemePreference>(
    'cognita-theme-preference',
    'system'
  );

  // Determinar si es modo oscuro
  const isDark = theme === 'dark';

  // Obtener tema del sistema
  const getSystemTheme = useCallback((): Theme => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }, []);

  // Aplicar tema al DOM
  const applyTheme = useCallback((newTheme: Theme) => {
    try {
      // Remover clases existentes
      document.documentElement.classList.remove('light', 'dark');
      
      // Agregar clase del tema actual
      document.documentElement.classList.add(newTheme);
      
      // Actualizar meta theme-color para móviles
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute('content', newTheme === 'dark' ? '#0a0a0a' : '#ffffff');
      }
      
      // Actualizar title color para iOS
      const metaAppleWebAppStatusBarStyle = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      if (metaAppleWebAppStatusBarStyle) {
        metaAppleWebAppStatusBarStyle.setAttribute('content', newTheme === 'dark' ? 'black-translucent' : 'default');
      }
      
    } catch (error) {
      console.error('Error applying theme:', error);
    }
  }, []);

  // Establecer preferencia del tema
  const setThemePreference = useCallback((preference: ThemePreference) => {
    setThemePreferenceState(preference);
  }, [setThemePreferenceState]);

  // Actualizar tema basado en preferencias
  const updateTheme = useCallback(() => {
    let newTheme: Theme;

    if (themePreference === 'system') {
      newTheme = getSystemTheme();
    } else {
      newTheme = themePreference;
    }

    setThemeState(newTheme);
    applyTheme(newTheme);
  }, [themePreference, getSystemTheme, applyTheme]);

  // Inicializar tema
  useEffect(() => {
    updateTheme();
  }, [updateTheme]);

  // Escuchar cambios en preferencias del sistema
  useEffect(() => {
    if (themePreference !== 'system') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = () => {
      if (themePreference === 'system') {
        updateTheme();
      }
    };

    // Usar callback para mejor compatibilidad
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      // Fallback para navegadores antiguos
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, [themePreference, updateTheme]);

  // Cambiar tema manualmente
  const toggleTheme = useCallback(() => {
    const newTheme = isDark ? 'light' : 'dark';
    setThemePreference(newTheme);
  }, [isDark, setThemePreference]);

  // Establecer tema específico
  const setTheme = useCallback((newTheme: Theme) => {
    setThemePreference(newTheme);
  }, [setThemePreference]);

  return {
    theme,
    themePreference,
    isDark,
    toggleTheme,
    setTheme,
    setThemePreference,
    getSystemTheme,
    applyTheme,
  };
};

// Hook específico para animaciones basadas en tema
export const useThemeAnimations = () => {
  const { isDark } = useTheme();

  const fadeTransition = {
    transition: 'background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease',
  };

  const glassEffect = {
    background: isDark 
      ? 'rgba(0, 0, 0, 0.8)' 
      : 'rgba(255, 255, 255, 0.8)',
    backdropFilter: 'blur(10px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
  };

  const glowEffect = {
    boxShadow: isDark 
      ? '0 0 20px rgba(59, 130, 246, 0.3)' 
      : '0 0 20px rgba(59, 130, 246, 0.2)',
  };

  const textColors = {
    primary: isDark ? '#ffffff' : '#1a1a1a',
    secondary: isDark ? '#cccccc' : '#666666',
    muted: isDark ? '#999999' : '#999999',
  };

  const surfaceColors = {
    background: isDark ? '#0a0a0a' : '#ffffff',
    surface: isDark ? 'rgba(0, 0, 0, 0.9)' : 'rgba(255, 255, 255, 0.95)',
    card: isDark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.9)',
  };

  const borderColors = {
    primary: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
    secondary: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
  };

  return {
    isDark,
    fadeTransition,
    glassEffect,
    glowEffect,
    textColors,
    surfaceColors,
    borderColors,
  };
};

// Hook para integrar con Tailwind CSS
export const useTailwindTheme = () => {
  const { theme, toggleTheme, setTheme, themePreference, isDark } = useTheme();

  // Clases de Tailwind basadas en el tema
  const themeClasses = {
    body: isDark ? 'dark' : 'light',
    background: isDark ? 'bg-gray-900' : 'bg-gray-50',
    surface: isDark 
      ? 'bg-gray-800/80 border-gray-700' 
      : 'bg-white/90 border-gray-200',
    text: {
      primary: isDark ? 'text-white' : 'text-gray-900',
      secondary: isDark ? 'text-gray-300' : 'text-gray-600',
      muted: isDark ? 'text-gray-500' : 'text-gray-500',
    },
    border: isDark ? 'border-gray-700' : 'border-gray-200',
    hover: isDark 
      ? 'hover:bg-gray-700' 
      : 'hover:bg-gray-100',
    focus: isDark 
      ? 'focus:ring-gray-600 focus:border-gray-500' 
      : 'focus:ring-blue-500 focus:border-blue-500',
  };

  // Clases específicas para efectos de vidrio
  const glassClasses = {
    card: isDark 
      ? 'bg-black/20 border-white/10 backdrop-blur-lg' 
      : 'bg-white/80 border-white/20 backdrop-blur-lg',
    modal: isDark 
      ? 'bg-gray-900/95 border-gray-700 backdrop-blur-xl' 
      : 'bg-white/95 border-gray-200 backdrop-blur-xl',
  };

  // Clases para botones
  const buttonClasses = {
    primary: isDark 
      ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-500' 
      : 'bg-blue-500 hover:bg-blue-600 text-white border-blue-400',
    secondary: isDark 
      ? 'bg-gray-700 hover:bg-gray-600 text-white border-gray-600' 
      : 'bg-gray-200 hover:bg-gray-300 text-gray-900 border-gray-300',
    ghost: isDark 
      ? 'hover:bg-gray-800 text-gray-300 border-gray-700' 
      : 'hover:bg-gray-100 text-gray-700 border-gray-200',
  };

  return {
    theme,
    isDark,
    toggleTheme,
    setTheme,
    themePreference,
    themeClasses,
    glassClasses,
    buttonClasses,
  };
};