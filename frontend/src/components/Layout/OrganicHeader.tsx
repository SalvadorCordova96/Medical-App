import React, { useEffect, useState } from 'react';
import { BioHeart, BioLungs, BioBrain, BioNervous } from './BioComponents';
import { dashboardService } from '../../services/dashboardService';

interface OrganicStatus {
    heart: {
        bpm: number;
        status: 'tachycardia' | 'normal' | 'bradycardia';
    };
    lungs: {
        rate: number;
        status: 'agitated' | 'normal' | 'deep';
    };
    brain: {
        state: 'thinking_intense' | 'thinking_mild' | 'idle';
        brightness: number;
    };
    nervous: {
        status: 'tension_low' | 'homeostasis' | 'euphoria';
        trend?: 'up' | 'down' | 'stable';
    };
}

/**
 * OrganicHeader - Contenedor de Signos Vitales del Sistema
 * 
 * Muestra los indicadores biológicos del sistema en el header.
 * Actualiza cada 10 segundos consultando /api/v1/dashboard/organic-status
 */
export const OrganicHeader: React.FC = () => {
    const [vitals, setVitals] = useState<OrganicStatus | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchVitals = async () => {
        try {
            const data = await dashboardService.getOrganicStatus();
            setVitals(data);
            setError(null);
        } catch (err) {
            console.error('Error fetching organic vitals:', err);
            setError(err instanceof Error ? err.message : 'Unknown error');

            // Fallback a valores seguros
            setVitals({
                heart: { bpm: 70, status: 'normal' },
                lungs: { rate: 16, status: 'normal' },
                brain: { state: 'idle', brightness: 0.2 },
                nervous: { status: 'homeostasis', trend: 'stable' }
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        // Fetch inicial
        fetchVitals();

        // Actualizar cada 10 segundos
        const interval = setInterval(fetchVitals, 10000);

        return () => clearInterval(interval);
    }, []);

    if (isLoading) {
        return (
            <div className="organic-header-loading" style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                padding: '0 16px'
            }}>
                <div style={{ fontSize: '12px', color: '#999' }}>Cargando signos vitales...</div>
            </div>
        );
    }

    if (!vitals) {
        return null;
    }

    return (
        <div
            className="organic-header"
            style={{
                display: 'flex',
                gap: '16px',
                alignItems: 'center',
                padding: '8px 16px',
                backgroundColor: 'rgba(0, 0, 0, 0.02)',
                borderRadius: '8px'
            }}
            title="Signos Vitales del Sistema"
        >
            <BioHeart bpm={vitals.heart.bpm} status={vitals.heart.status} />
            <BioLungs rate={vitals.lungs.rate} status={vitals.lungs.status} />
            <BioBrain state={vitals.brain.state} brightness={vitals.brain.brightness} />
            <BioNervous status={vitals.nervous.status} trend={vitals.nervous.trend || 'stable'} />

            {error && (
                <div
                    style={{
                        fontSize: '10px',
                        color: '#FF6B6B',
                        marginLeft: '8px',
                        opacity: 0.7
                    }}
                    title={`Error: ${error}`}
                >
                    ⚠️
                </div>
            )}
        </div>
    );
};
