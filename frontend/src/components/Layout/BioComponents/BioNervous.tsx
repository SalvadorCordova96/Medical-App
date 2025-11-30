import React from 'react';
import { motion } from 'framer-motion';

interface BioNervousProps {
    status: 'tension_low' | 'homeostasis' | 'euphoria';
    trend: 'up' | 'down' | 'stable';
}

/**
 * BioNervous - Componente de Sistema Nervioso
 * 
 * Representa la tensión histórica del sistema (comparativa 30 días).
 * - Tensión Baja: Caída significativa en citas
 * - Homeostasis: Estable
 * - Euforia: Crecimiento explosivo
 */
export const BioNervous: React.FC<BioNervousProps> = ({ status, trend }) => {
    // Colores según estado
    const colors = {
        tension_low: {
            stroke: '#FFA07A',
            fill: '#FF6347'
        },
        homeostasis: {
            stroke: '#98D8C8',
            fill: '#6BCF7F'
        },
        euphoria: {
            stroke: '#FFD700',
            fill: '#FFA500'
        }
    };

    const color = colors[status];

    // Generar puntos de onda según tendencia
    const wavePoints = trend === 'up'
        ? "M2,20 Q8,15 16,10 T30,5"
        : trend === 'down'
            ? "M2,10 Q8,15 16,20 T30,25"
            : "M2,16 Q8,14 16,16 T30,16";

    return (
        <div className="bio-nervous-container" style={{ width: '40px', height: '40px', position: 'relative' }}>
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                {/* Waveform */}
                <motion.path
                    d={wavePoints}
                    fill="none"
                    stroke={color.stroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                    animate={{
                        strokeDashoffset: [0, -20],
                    }}
                    style={{
                        strokeDasharray: "5 5"
                    }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "linear"
                    }}
                />

                {/* Pulse dots */}
                {[0, 1, 2].map((i) => (
                    <motion.circle
                        key={i}
                        cx={8 + i * 8}
                        cy={trend === 'up' ? 10 - i * 3 : trend === 'down' ? 10 + i * 3 : 16}
                        r="2"
                        fill={color.fill}
                        animate={{
                            scale: [1, 1.5, 1],
                            opacity: [0.6, 1, 0.6],
                        }}
                        transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: i * 0.3
                        }}
                    />
                ))}
            </svg>

            {/* Status Label */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '-18px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '9px',
                    fontWeight: 'bold',
                    color: color.fill,
                    whiteSpace: 'nowrap'
                }}
            >
                {status === 'euphoria' ? '↑ Creciendo' : status === 'tension_low' ? '↓ Bajando' : '→ Estable'}
            </div>
        </div>
    );
};
