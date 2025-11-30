/**
 * Hook personalizado para gestión de datos médicos
 */

import { useState, useEffect, useCallback } from 'react';
import { medicalService } from '../services/medicalService';
import {
    Appointment,
    AppointmentFilters,
    MedicalStats
} from '../types/medical';
import { useToast } from './useToast';

export const useMedical = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [stats, setStats] = useState<MedicalStats | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [currentFilters, setCurrentFilters] = useState<AppointmentFilters>({});

    const { success, error: showError } = useToast();

    /**
     * Carga citas con filtros opcionales
     */
    const loadAppointments = useCallback(async (filters?: AppointmentFilters) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await medicalService.getAppointments(filters);
            setAppointments(response.appointments);
            setTotal(response.total);
            setCurrentFilters(filters || {});
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Error cargando citas';
            setError(errorMsg);
            showError('Error', errorMsg);
        } finally {
            setIsLoading(false);
        }
    }, [showError]);

    /**
     * Carga estadísticas
     */
    const loadStats = useCallback(async (filters?: { fecha_inicio?: string; fecha_fin?: string }) => {
        try {
            const data = await medicalService.getStats(filters);
            setStats(data);
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Error cargando estadísticas';
            showError('Error', errorMsg);
        }
    }, [showError]);

    /**
     * Crea una nueva cita
     */
    const createAppointment = useCallback(async (appointment: Omit<Appointment, 'id' | 'created_at'>) => {
        setIsLoading(true);
        setError(null);

        try {
            const newAppointment = await medicalService.createAppointment(appointment);
            setAppointments(prev => [newAppointment, ...prev]);
            setTotal(prev => prev + 1);
            success('Cita creada', `Cita para ${appointment.paciente} creada correctamente`);
            return newAppointment;
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Error creando cita';
            setError(errorMsg);
            showError('Error', errorMsg);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [success, showError]);

    /**
     * Actualiza una cita existente
     */
    const updateAppointment = useCallback(async (
        id: number,
        data: Partial<Omit<Appointment, 'id' | 'created_at'>>
    ) => {
        setIsLoading(true);
        setError(null);

        try {
            const updated = await medicalService.updateAppointment(id, data);
            setAppointments(prev =>
                prev.map(apt => apt.id === id ? updated : apt)
            );
            success('Cita actualizada', 'Los cambios se guardaron correctamente');
            return updated;
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Error actualizando cita';
            setError(errorMsg);
            showError('Error', errorMsg);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [success, showError]);

    /**
     * Elimina una cita
     */
    const deleteAppointment = useCallback(async (id: number) => {
        setIsLoading(true);
        setError(null);

        try {
            await medicalService.deleteAppointment(id);
            setAppointments(prev => prev.filter(apt => apt.id !== id));
            setTotal(prev => prev - 1);
            success('Cita eliminada', 'La cita se eliminó correctamente');
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Error eliminando cita';
            setError(errorMsg);
            showError('Error', errorMsg);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [success, showError]);

    /**
     * Exporta a Excel
     */
    const exportToExcel = useCallback(async () => {
        try {
            await medicalService.exportToExcel(appointments);
            success('Exportación exitosa', `${appointments.length} citas exportadas a Excel`);
        } catch (err) {
            showError('Error', 'Error exportando a Excel');
        }
    }, [appointments, success, showError]);

    /**
     * Importa desde Excel
     */
    const importFromExcel = useCallback(async (file: File) => {
        setIsLoading(true);

        try {
            const importedAppointments = await medicalService.importFromExcel(file);

            // Crear todas las citas importadas
            let created = 0;
            let failed = 0;

            for (const apt of importedAppointments) {
                try {
                    await medicalService.createAppointment(apt);
                    created++;
                } catch {
                    failed++;
                }
            }

            // Recargar lista
            await loadAppointments(currentFilters);

            if (failed === 0) {
                success('Importación exitosa', `${created} citas importadas correctamente`);
            } else {
                showError('Importación parcial', `${created} citas importadas, ${failed} fallidas`);
            }
        } catch (err) {
            showError('Error', 'Error importando archivo Excel');
        } finally {
            setIsLoading(false);
        }
    }, [currentFilters, loadAppointments, success, showError]);

    /**
     * Carga inicial
     */
    useEffect(() => {
        loadAppointments();
        loadStats();
    }, []);

    return {
        // Data
        appointments,
        stats,
        total,
        isLoading,
        error,
        currentFilters,

        // Actions
        loadAppointments,
        loadStats,
        createAppointment,
        updateAppointment,
        deleteAppointment,
        exportToExcel,
        importFromExcel,
    };
};
