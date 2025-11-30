import React from 'react';
import { motion } from 'framer-motion';

interface BioHeartProps {
    bpm: number;
    status: 'tachycardia' | 'normal' | 'bradycardia';
}

/**
 * BioHeart - Componente de Corazón Orgánico
 * 
 * Representa el ritmo operativo de la clínica mediante un corazón animado.
 * - Taquicardia (>= 4 citas/hora): Latido rápido, color rojo/naranja
 * - Normal (1-3 citas/hora): Latido constante, color verde/azul
 * - Bradicardia (0 citas/hora): Latido lento, color azul pálido
 */
export const BioHeart: React.FC<BioHeartProps> = ({ bpm, status }) => {
    // Calcular duración de la animación basada en BPM
    // 60 BPM = 1 segundo por latido
    const duration = 60 / bpm;

    // Colores según estado
    const colors = {
        tachycardia: {
            fill: '#FF4444',
            glow: '#FF8800'
        },
        normal: {
            fill: '#00AA88',
            glow: '#00DDAA'
        },
        bradycardia: {
            fill: '#6699CC',
            glow: '#88BBEE'
        }
    };

    const color = colors[status];

    return (
        <div className="bio-heart-container" style={{ width: '40px', height: '40px', position: 'relative' }}>
            <motion.svg
                viewBox="0 0 32 32"
                xmlns="http://www.w3.org/2000/svg"
                animate={{
                    scale: [1, 1.15, 1],
                }}
                transition={{
                    duration,
                    repeat: Infinity,
                    ease: "easeInOut"
                }}
            >
                {/* Glow effect */}
                <defs>
                    <filter id="heart-glow">
                        <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Heart path */}
                <motion.path
                    d="M16,28 C16,28 4,18 4,11 C4,7 7,4 10,4 C12,4 14,5 16,7 C18,5 20,4 22,4 C25,4 28,7 28,11 C28,18 16,28 16,28 Z"
                    fill={color.fill}
                    stroke={color.glow}
                    strokeWidth="1"
                    filter="url(#heart-glow)"
                    animate={{
                        fill: [color.fill, color.glow, color.fill],
                    }}
                    transition={{
                        duration,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />
            </motion.svg>

            {/* BPM Label */}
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
                {bpm} BPM
            </div>
        </div>
    );
};
