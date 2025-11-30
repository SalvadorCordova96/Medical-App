import React from 'react';
import { motion } from 'framer-motion';

interface BioLungsProps {
    rate: number; // Respiraciones por minuto
    status: 'agitated' | 'normal' | 'deep';
}

/**
 * BioLungs - Componente de Pulmones Orgánicos
 * 
 * Representa la capacidad y flujo del sistema mediante pulmones animados.
 * - Agitada (>80% ocupación): Respiración rápida
 * - Normal (40-79% ocupación): Respiración rítmica
 * - Profunda (<40% ocupación): Respiración lenta y amplia
 */
export const BioLungs: React.FC<BioLungsProps> = ({ rate, status }) => {
    // Calcular duración de la animación basada en respiraciones/min
    const duration = 60 / rate;

    // Colores según estado
    const colors = {
        agitated: {
            fill: '#FF6B6B',
            stroke: '#FF4444'
        },
        normal: {
            fill: '#4ECDC4',
            stroke: '#00AA88'
        },
        deep: {
            fill: '#95E1D3',
            stroke: '#6699CC'
        }
    };

    const color = colors[status];

    // Amplitud de la expansión según estado
    const scaleRange = {
        agitated: [1, 1.1, 1],
        normal: [1, 1.2, 1],
        deep: [1, 1.3, 1]
    };

    return (
        <div className="bio-lungs-container" style={{ width: '40px', height: '40px', position: 'relative' }}>
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                {/* Pulmón Izquierdo */}
                <motion.ellipse
                    cx="10"
                    cy="16"
                    rx="6"
                    ry="10"
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth="1"
                    animate={{
                        ry: status === 'deep' ? [10, 13, 10] : [10, 11, 10],
                    }}
                    transition={{
                        duration,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />

                {/* Pulmón Derecho */}
                <motion.ellipse
                    cx="22"
                    cy="16"
                    rx="6"
                    ry="10"
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth="1"
                    animate={{
                        ry: status === 'deep' ? [10, 13, 10] : [10, 11, 10],
                    }}
                    transition={{
                        duration,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />

                {/* Tráquea */}
                <rect
                    x="14"
                    y="4"
                    width="4"
                    height="8"
                    fill={color.stroke}
                    rx="2"
                />
            </svg>

            {/* Rate Label */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '-18px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '9px',
                    fontWeight: 'bold',
                    color: color.stroke,
                    whiteSpace: 'nowrap'
                }}
            >
                {rate} rpm
            </div>
        </div>
    );
};
