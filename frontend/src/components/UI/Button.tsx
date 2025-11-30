// Componente Button reutilizable
import React from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    children,
    disabled,
    ...props
  }, ref) => {
    // Clases base del botón
    const baseClasses = [
      'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200',
      'focus:outline-none focus:ring-2 focus:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      'transform hover:scale-105 active:scale-95',
    ];

    // Clases por variante
    const variantClasses = {
      primary: [
        'bg-blue-600 hover:bg-blue-700 text-white border border-blue-500',
        'focus:ring-blue-500 shadow-lg hover:shadow-xl',
        'dark:bg-blue-500 dark:hover:bg-blue-600 dark:border-blue-400',
      ].join(' '),

      secondary: [
        'bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300',
        'focus:ring-gray-500',
        'dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white dark:border-gray-600',
      ].join(' '),

      outline: [
        'bg-transparent hover:bg-gray-50 text-gray-700 border border-gray-300',
        'focus:ring-gray-500',
        'dark:text-gray-300 dark:hover:bg-gray-800 dark:border-gray-600',
      ].join(' '),

      ghost: [
        'bg-transparent hover:bg-gray-100 text-gray-700 border border-transparent',
        'hover:border-gray-200',
        'dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:border-gray-700',
      ].join(' '),

      danger: [
        'bg-red-600 hover:bg-red-700 text-white border border-red-500',
        'focus:ring-red-500',
        'dark:bg-red-500 dark:hover:bg-red-600 dark:border-red-400',
      ].join(' '),

      success: [
        'bg-green-600 hover:bg-green-700 text-white border border-green-500',
        'focus:ring-green-500',
        'dark:bg-green-500 dark:hover:bg-green-600 dark:border-green-400',
      ].join(' '),
    };

    // Clases por tamaño
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-sm h-8',
      md: 'px-4 py-2 text-sm h-10',
      lg: 'px-6 py-3 text-base h-12',
    };

    // Combinar todas las clases
    const buttonClasses = cn(
      baseClasses,
      variantClasses[variant],
      sizeClasses[size],
      className
    );

    return (
      <button
        className={buttonClasses}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Cargando...</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            <span>{children}</span>
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </div>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;