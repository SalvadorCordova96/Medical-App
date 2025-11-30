import React from 'react';
import { format, isSameDay, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import DayColumn from './DayColumn';
import { Appointment } from '../../../types/medical';

interface WeeklyGridProps {
    currentDate: Date;
    weekDays: Date[];
    view: 'week' | 'day';
    onAppointmentClick?: (appointment: Appointment) => void;
}

const WeeklyGrid: React.FC<WeeklyGridProps> = ({ currentDate, weekDays, view, onAppointmentClick }) => {
    // Generar horas del día (00:00 - 23:30)
    const hours = Array.from({ length: 24 }, (_, i) => i);

    // Filtrar días según la vista
    const daysToShow = view === 'week'
        ? weekDays
        : weekDays.filter(day => isSameDay(day, currentDate));

    return (
        <div className="flex flex-col h-full border rounded-lg bg-card shadow-sm overflow-hidden">
            {/* Cabecera de días */}
            <div className="flex border-b bg-muted/30">
                {/* Espacio para la columna de hora */}
                <div className="w-16 flex-shrink-0 border-r bg-background/50" />

                {/* Días */}
                <div className={`flex-1 grid ${view === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}>
                    {daysToShow.map((day) => (
                        <div
                            key={day.toISOString()}
                            className={`
                p-2 text-center border-r last:border-r-0 transition-colors
                ${isToday(day) ? 'bg-primary/5' : ''}
              `}
                        >
                            <div className={`text-xs font-medium uppercase mb-1 ${isToday(day) ? 'text-primary' : 'text-muted-foreground'}`}>
                                {format(day, 'EEE', { locale: es })}
                            </div>
                            <div className={`
                text-xl font-bold w-8 h-8 flex items-center justify-center mx-auto rounded-full
                ${isToday(day) ? 'bg-primary text-primary-foreground' : ''}
              `}>
                                {format(day, 'd')}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Grid Scrollable */}
            <div className="flex-1 overflow-y-auto relative custom-scrollbar">
                <div className="flex min-h-[1440px]"> {/* 24h * 60px/h = 1440px */}

                    {/* Columna de Horas */}
                    <div className="w-16 flex-shrink-0 border-r bg-background sticky left-0 z-10">
                        {hours.map((hour) => (
                            <div key={hour} className="h-[60px] relative border-b border-dashed border-border/50">
                                <span className="absolute -top-3 right-2 text-xs text-muted-foreground bg-background px-1">
                                    {hour.toString().padStart(2, '0')}:00
                                </span>
                                {/* Línea de media hora */}
                                <div className="absolute top-1/2 w-full border-t border-dotted border-border/30" />
                            </div>
                        ))}
                    </div>

                    {/* Columnas de Días */}
                    <div className={`flex-1 grid ${view === 'week' ? 'grid-cols-7' : 'grid-cols-1'} relative`}>
                        {/* Líneas de fondo para las horas */}
                        <div className="absolute inset-0 grid grid-rows-[repeat(24,60px)] pointer-events-none">
                            {hours.map((hour) => (
                                <div key={`line-${hour}`} className="border-b border-dashed border-border/50 w-full h-full" />
                            ))}
                        </div>

                        {/* Columnas Droppable */}
                        {daysToShow.map((day) => (
                            <DayColumn
                                key={day.toISOString()}
                                date={day}
                                onAppointmentClick={onAppointmentClick}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeeklyGrid;
