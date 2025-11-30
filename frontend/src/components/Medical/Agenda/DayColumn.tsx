import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { isSameDay } from 'date-fns';
import AppointmentCard from './AppointmentCard';
import { Appointment } from '../../../types/medical';

// Mock data temporal
const MOCK_APPOINTMENTS: Appointment[] = [
    {
        id: 1,
        fecha: '2025-11-24',
        hora: '09:00',
        paciente: 'Juan Pérez',
        profesional: 'Dr. García',
        motivo: 'Consulta General',
        monto: 500,
        estado: 'confirmada',
        duracion: 60 // min
    },
    {
        id: 2,
        fecha: '2025-11-24',
        hora: '11:30',
        paciente: 'María López',
        profesional: 'Dra. Ruiz',
        motivo: 'Limpieza Dental',
        monto: 800,
        estado: 'pendiente',
        duracion: 30
    },
    {
        id: 3,
        fecha: '2025-11-25',
        hora: '10:00',
        paciente: 'Carlos Diaz',
        profesional: 'Dr. García',
        motivo: 'Revisión',
        monto: 300,
        estado: 'concluida',
        duracion: 45
    }
];

interface DayColumnProps {
    date: Date;
    onAppointmentClick?: (appointment: Appointment) => void;
}

const DayColumn: React.FC<DayColumnProps> = ({ date, onAppointmentClick }) => {
    const { setNodeRef, isOver } = useDroppable({
        id: date.toISOString(),
    });

    // Filtrar citas para este día
    const dayAppointments = MOCK_APPOINTMENTS.filter(apt =>
        isSameDay(new Date(apt.fecha), date)
    );

    return (
        <div
            ref={setNodeRef}
            className={`
        relative border-r last:border-r-0 h-full min-h-[1440px] transition-colors
        ${isOver ? 'bg-primary/5' : 'bg-transparent'}
      `}
        >
            {dayAppointments.map((apt) => (
                <AppointmentCard
                    key={apt.id}
                    appointment={apt}
                    onClick={onAppointmentClick}
                />
            ))}
        </div>
    );
};

export default DayColumn;
