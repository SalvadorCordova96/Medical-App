import React, { useState, useEffect } from 'react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { Appointment } from '../../../types/medical';
import { format } from 'date-fns';
import { Clock, ChevronUp, ChevronDown } from 'lucide-react';

interface RescheduleModalProps {
    appointment: Appointment | null;
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (appointmentId: number, newDate: string, newTime: string) => void;
}

const RescheduleModal: React.FC<RescheduleModalProps> = ({
    appointment,
    isOpen,
    onClose,
    onConfirm
}) => {
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
    const [hours, setHours] = useState(9);
    const [minutes, setMinutes] = useState(30);

    useEffect(() => {
        if (appointment && appointment.hora) {
            const [h, m] = appointment.hora.split(':').map(Number);
            setHours(h);
            setMinutes(m);
        }
    }, [appointment]);

    if (!appointment) return null;

    const incrementHours = () => {
        setHours(prev => (prev + 1) % 24);
    };

    const decrementHours = () => {
        setHours(prev => (prev - 1 + 24) % 24);
    };

    const incrementMinutes = () => {
        setMinutes(prev => {
            const newMin = prev + 5;
            if (newMin >= 60) {
                incrementHours();
                return 0;
            }
            return newMin;
        });
    };

    const decrementMinutes = () => {
        setMinutes(prev => {
            const newMin = prev - 5;
            if (newMin < 0) {
                decrementHours();
                return 55;
            }
            return newMin;
        });
    };

    const handleConfirm = () => {
        if (selectedDate && appointment.id) {
            const newTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
            onConfirm(
                appointment.id,
                format(selectedDate, 'yyyy-MM-dd'),
                newTime
            );
            onClose();
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Reagendar Cita"
            description={`Selecciona nueva fecha y hora para ${appointment.paciente}`}
            size="sm"
        >
            <div className="py-4 space-y-6">
                {/* Date Picker */}
                <div className="flex justify-center border rounded-md p-4 bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
                    <div className="w-full">
                        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Fecha</label>
                        <input
                            type="date"
                            className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 dark:border-gray-600 dark:text-white"
                            value={selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''}
                            onChange={(e) => setSelectedDate(new Date(e.target.value))}
                        />
                    </div>
                </div>

                {/* Time Picker */}
                <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
                    <label className="block text-sm font-medium mb-3 flex items-center gap-2 text-gray-700 dark:text-gray-300">
                        <Clock className="w-4 h-4" />
                        Hora de la Cita
                    </label>

                    <div className="flex items-center justify-center gap-4">
                        {/* Hours */}
                        <div className="flex flex-col items-center">
                            <button
                                type="button"
                                onClick={incrementHours}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                            >
                                <ChevronUp className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </button>
                            <div className="w-20 h-16 flex items-center justify-center bg-white dark:bg-gray-900 border-2 border-emerald-500 rounded-lg my-2">
                                <span className="text-3xl font-bold text-gray-800 dark:text-white">
                                    {hours.toString().padStart(2, '0')}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={decrementHours}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                            >
                                <ChevronDown className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </button>
                            <span className="text-xs text-gray-500 mt-1">Horas</span>
                        </div>

                        <span className="text-3xl font-bold text-gray-400">:</span>

                        {/* Minutes */}
                        <div className="flex flex-col items-center">
                            <button
                                type="button"
                                onClick={incrementMinutes}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                            >
                                <ChevronUp className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </button>
                            <div className="w-20 h-16 flex items-center justify-center bg-white dark:bg-gray-900 border-2 border-emerald-500 rounded-lg my-2">
                                <span className="text-3xl font-bold text-gray-800 dark:text-white">
                                    {minutes.toString().padStart(2, '0')}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={decrementMinutes}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                            >
                                <ChevronDown className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </button>
                            <span className="text-xs text-gray-500 mt-1">Minutos</span>
                        </div>
                    </div>

                    <p className="text-center text-sm text-gray-500 mt-4">
                        Hora seleccionada: <span className="font-bold text-emerald-600">
                            {hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}
                        </span>
                    </p>
                    <p className="text-center text-xs text-gray-400 mt-1">
                        Duración: {appointment.duracion || 30} minutos
                    </p>
                </div>
            </div>

            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>
                    Cancelar
                </Button>
                <Button
                    onClick={handleConfirm}
                    disabled={!selectedDate}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                >
                    Confirmar Cambio
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default RescheduleModal;
