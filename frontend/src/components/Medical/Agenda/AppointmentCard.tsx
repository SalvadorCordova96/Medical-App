import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Appointment } from '../../../types/medical';
import { Clock, User } from 'lucide-react';

interface AppointmentCardProps {
    appointment: Appointment;
    onClick?: (appointment: Appointment) => void;
}

const AppointmentCard: React.FC<AppointmentCardProps> = ({ appointment, onClick }) => {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: appointment.id?.toString() || 'temp-id',
        data: appointment,
    });

    // Calcular posición y altura
    // Asumimos formato HH:MM
    const [hours, minutes] = (appointment.hora || '00:00').split(':').map(Number);
    const startMinutes = hours * 60 + minutes;
    const duration = appointment.duracion || 30; // Default 30 min

    // 1 minuto = 1 pixel (según WeeklyGrid)
    const top = startMinutes;
    const height = duration;

    const style: React.CSSProperties = {
        top: `${top}px`,
        height: `${height}px`,
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        zIndex: isDragging ? 50 : 10,
    };

    // Colores según estado
    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'confirmada': return 'bg-green-100 border-green-300 text-green-800 hover:bg-green-200';
            case 'pendiente': return 'bg-yellow-100 border-yellow-300 text-yellow-800 hover:bg-yellow-200';
            case 'cancelada': return 'bg-red-100 border-red-300 text-red-800 hover:bg-red-200';
            case 'concluida': return 'bg-blue-100 border-blue-300 text-blue-800 hover:bg-blue-200';
            default: return 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200';
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            onClick={() => onClick?.(appointment)}
            className={`
        absolute left-1 right-1 rounded-md border shadow-sm p-1 text-xs cursor-grab active:cursor-grabbing overflow-hidden transition-colors
        ${getStatusColor(appointment.estado)}
        ${isDragging ? 'opacity-50 shadow-xl ring-2 ring-primary' : ''}
      `}
        >
            <div className="font-bold truncate flex items-center gap-1">
                <User className="w-3 h-3" />
                {appointment.paciente}
            </div>
            <div className="flex items-center gap-1 opacity-80 truncate">
                <Clock className="w-3 h-3" />
                {appointment.hora} - {duration}min
            </div>
            {height > 40 && (
                <div className="mt-1 truncate opacity-75 italic">
                    {appointment.motivo}
                </div>
            )}
        </div>
    );
};

export default AppointmentCard;
