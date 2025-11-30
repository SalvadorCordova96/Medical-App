// Hook personalizado para manejo de localStorage
import { useState, useEffect, useCallback } from 'react';

export const useLocalStorage = <T>(key: string, initialValue: T) => {
  // Obtener valor del localStorage o usar valor inicial
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Función para actualizar el valor
  const setValue = useCallback((value: T | ((val: T) => T)) => {
    try {
      // Permitir que value sea una función para actualizar el estado previo
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      
      // Guardar en el estado
      setStoredValue(valueToStore);
      
      // Guardar en localStorage
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  // Función para eliminar del localStorage
  const removeValue = useCallback(() => {
    try {
      setStoredValue(initialValue);
      window.localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue] as const;
};

// Hook para manejo de múltiples claves
export const useMultipleLocalStorage = <T extends Record<string, any>>(keys: Record<keyof T, any>) => {
  const [values, setValues] = useState<T>(() => {
    const initialValues: Partial<T> = {};
    
    Object.entries(keys).forEach(([key, defaultValue]) => {
      try {
        const item = window.localStorage.getItem(key);
        initialValues[key as keyof T] = item ? JSON.parse(item) : defaultValue;
      } catch (error) {
        console.error(`Error reading localStorage key "${key}":`, error);
        initialValues[key as keyof T] = defaultValue;
      }
    });
    
    return initialValues as T;
  });

  const updateValue = useCallback(<K extends keyof T>(key: K, value: T[K] | ((val: T[K]) => T[K])) => {
    setValues(prev => {
      const newValue = value instanceof Function ? value(prev[key]) : value;
      
      try {
        window.localStorage.setItem(String(key), JSON.stringify(newValue));
      } catch (error) {
        console.error(`Error setting localStorage key "${String(key)}":`, error);
      }
      
      return { ...prev, [key]: newValue };
    });
  }, []);

  const removeValue = useCallback((key: keyof T) => {
    setValues(prev => {
      const { [key]: removed, ...rest } = prev;
      
      try {
        window.localStorage.removeItem(String(key));
      } catch (error) {
        console.error(`Error removing localStorage key "${String(key)}":`, error);
      }
      
      return rest as T;
    });
  }, []);

  const clearAll = useCallback(() => {
    Object.keys(values).forEach(key => {
      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        console.error(`Error removing localStorage key "${key}":`, error);
      }
    });
    setValues(keys as T);
  }, [keys]);

  return {
    values,
    updateValue,
    removeValue,
    clearAll,
    setValues,
  };
};

// Hook para sincronización entre pestañas
export const useLocalStorageSync = <T>(key: string, initialValue: T) => {
  const [value, setValue] = useLocalStorage(key, initialValue);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setValue(JSON.parse(e.newValue));
        } catch (error) {
          console.error(`Error parsing localStorage value for key "${key}":`, error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, setValue]);

  return [value, setValue] as const;
};

// Hook para datos temporales (con expiración)
export const useLocalStorageWithExpiry = <T>(key: string, initialValue: T, expiryMs: number) => {
  const [value, setValue] = useLocalStorage(key, initialValue);

  const setValueWithExpiry = useCallback((newValue: T | ((val: T) => T)) => {
    const valueToStore = newValue instanceof Function ? newValue(value) : newValue;
    const expiry = Date.now() + expiryMs;
    
    try {
      const data = { data: valueToStore, expiry };
      setValue(data as any);
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, value, expiryMs, setValue]);

  const clearExpired = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      setValue(initialValue);
    } catch (error) {
      console.error(`Error clearing localStorage key "${key}":`, error);
    }
  }, [key, initialValue, setValue]);

  return [value, setValueWithExpiry, clearExpired] as const;
};