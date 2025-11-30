import React from 'react';
import { motion } from 'framer-motion';

interface BioBrainProps {
    state: 'thinking_intense' | 'thinking_mild' | 'idle';
    brightness: number; // 0.0 - 1.0
}

/**
 * BioBrain - Componente de Cerebro Orgánico
 * 
 * Representa la actividad cognitiva del sistema (uso de IA).
 * - Pensando Intenso (>10 queries/5min): Brillo máximo y pulsante
 * - Pensando Leve (1-10 queries/5min): Brillo medio
 * - Reposo (0 queries): Brillo mínimo
 */
export const BioBrain: React.FC<BioBrainProps> = ({ state, brightness }) => {
    // Colores según estado
    const colors = {
        thinking_intense: {
            base: '#FF6B9D',
            glow: '#FFD93D'
        },
        thinking_mild: {
            base: '#A8DADC',
            glow: '#6FFFE9'
        },
        idle: {
            base: '#6C757D',
            glow: '#ADB5BD'
        }
    };

    const color = colors[state];

    return (
        <div className="bio-brain-container" style={{ width: '40px', height: '40px', position: 'relative' }}>
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <filter id="brain-glow">
                        <feGaussianBlur stdDeviation={brightness * 3} result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Brain Shape (simplified) */}
                <motion.path
                    d="M16,6 C12,6 8,8 8,12 C8,14 9,16 10,17 C8,18 6,20 6,23 C6,26 9,28 12,28 L20,28 C23,28 26,26 26,23 C26,20 24,18 22,17 C23,16 24,14 24,12 C24,8 20,6 16,6 Z"
                    fill={color.base}
                    stroke={color.glow}
                    strokeWidth="1.5"
                    filter="url(#brain-glow)"
                    animate={{
                        opacity: state === 'thinking_intense' ? [0.8, 1, 0.8] : 1,
                    }}
                    transition={{
                        duration: 1.5,
                        repeat: state === 'thinking_intense' ? Infinity : 0,
                        ease: "easeInOut"
                    }}
                />

                {/* Neural connections (decorative lines) */}
                {state !== 'idle' && (
                    <>
                        <motion.line
                            x1="12" y1="14" x2="16" y2="16"
                            stroke={color.glow}
                            strokeWidth="1"
                            opacity={brightness}
                            animate={{
                                opacity: [brightness * 0.5, brightness, brightness * 0.5],
                            }}
                            transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                ease: "easeInOut"
                            }}
                        />
                        <motion.line
                            x1="20" y1="14" x2="16" y2="16"
                            stroke={color.glow}
                            strokeWidth="1"
                            opacity={brightness}
                            animate={{
                                opacity: [brightness * 0.5, brightness, brightness * 0.5],
                            }}
                            transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                ease: "easeInOut",
                                delay: 0.4
                            }}
                        />
                    </>
                )}
            </svg>

            {/* State Label */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '-18px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '9px',
                    fontWeight: 'bold',
                    color: color.glow,
                    whiteSpace: 'nowrap'
                }}
            >
                {state === 'thinking_intense' ? 'PENSANDO' : state === 'thinking_mild' ? 'Activo' : 'Reposo'}
            </div>
        </div>
    );
};
