// Componente Card reutilizable
import React from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  className?: string;
  children: React.ReactNode;
  variant?: 'default' | 'glass' | 'outlined' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  onClick?: () => void;
  role?: string; // Permitir customizar el role
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({
    className,
    children,
    variant = 'default',
    padding = 'md',
    hover = false,
    onClick,
    role = 'div',
    ...props
  }, ref) => {
    // Clases base de la card
    const baseClasses = [
      'rounded-xl transition-all duration-200',
      'border',
    ];

    // Clases por variante
    const variantClasses = {
      default: [
        'bg-white/95 border-gray-200/50 shadow-sm',
        'dark:bg-gray-800/90 dark:border-gray-700/50',
        'backdrop-blur-sm',
      ].join(' '),

      glass: [
        'bg-white/20 border-white/20 shadow-lg',
        'dark:bg-black/20 dark:border-white/10',
        'backdrop-blur-lg',
      ].join(' '),

      outlined: [
        'bg-transparent border-gray-300',
        'dark:border-gray-600',
      ].join(' '),

      elevated: [
        'bg-white border-gray-200 shadow-lg',
        'dark:bg-gray-800 dark:border-gray-700',
        'dark:shadow-black/25',
        'hover:shadow-xl',
      ].join(' '),
    };

    // Clases por padding
    const paddingClasses = {
      none: '',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-6',
    };

    // Clases de hover
    const hoverClasses = hover ? 'hover:scale-105 hover:shadow-lg' : '';

    // Clases de click
    const clickableClasses = onClick ? 'cursor-pointer' : '';

    const cardClasses = cn(
      baseClasses,
      variantClasses[variant],
      paddingClasses[padding],
      hoverClasses,
      clickableClasses,
      className
    );

    // Handler para keyboard (Enter y Space)
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (onClick && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onClick();
      }
    };

    return (
      <div
        className={cardClasses}
        ref={ref}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role={onClick ? 'button' : role}
        tabIndex={onClick ? 0 : undefined}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

// Componente para el header de la card
interface CardHeaderProps {
  className?: string;
  children: React.ReactNode;
}

const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex items-center justify-between pb-3 border-b border-gray-200/50 dark:border-gray-700/50', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardHeader.displayName = 'CardHeader';

// Componente para el contenido de la card
interface CardContentProps {
  className?: string;
  children: React.ReactNode;
}

const CardContent = React.forwardRef<HTMLDivElement, CardContentProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('pt-3', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardContent.displayName = 'CardContent';

// Componente para el footer de la card
interface CardFooterProps {
  className?: string;
  children: React.ReactNode;
}

const CardFooter = React.forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex items-center justify-between pt-3 border-t border-gray-200/50 dark:border-gray-700/50', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardContent, CardFooter };