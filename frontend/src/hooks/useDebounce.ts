import { useState, useEffect } from 'react';

/**
 * Hook para debounce (esperar a que usuario deje de escribir)
 * Evita hacer búsquedas en cada letra, espera 300ms de pausa
 * 
 * Sin debounce:
 * Usuario escribe "J" → Búsqueda 1
 * Usuario escribe "u" → Búsqueda 2  
 * Usuario escribe "a" → Búsqueda 3
 * Usuario escribe "n" → Búsqueda 4
 * Total: 4 búsquedas
 * 
 * Con debounce (300ms):
 * Usuario escribe "Juan" rápido → Espera 300ms → Búsqueda 1
 * Total: 1 búsqueda
 * 
 * @param value Valor a debouncear
 * @param delay Delay en milisegundos (default: 300ms)
 * @returns Valor debounceado
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Configurar timer para actualizar el valor después del delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup: limpiar timer si el valor cambia antes del delay
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}