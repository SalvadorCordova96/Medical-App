import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { CustomTag, CustomEvent } from '../../../types/medical';
import { medicalDynamicService } from '../../../services/medicalDynamicService';

interface DynamicEventModalProps {
    isOpen: boolean;
    onClose: () => void;
    tag: CustomTag | null;
    onSave: (event: CustomEvent) => void;
    initialDate?: Date;
}

const DynamicEventModal: React.FC<DynamicEventModalProps> = ({ isOpen, onClose, tag, onSave, initialDate }) => {
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [date, setDate] = useState('');
    const [time, setTime] = useState('09:00');
    const [duration, setDuration] = useState(30);

    useEffect(() => {
        if (isOpen && tag) {
            // Initialize form data
            const initialData: Record<string, any> = {};
            tag.fields.forEach(field => {
                initialData[field.id] = '';
            });
            setFormData(initialData);

            if (initialDate) {
                setDate(format(initialDate, 'yyyy-MM-dd'));
            } else {
                setDate(format(new Date(), 'yyyy-MM-dd'));
            }
        }
    }, [isOpen, tag, initialDate]);

    const handleInputChange = (fieldId: string, value: any) => {
        setFormData(prev => ({ ...prev, [fieldId]: value }));
    };

    const handleSave = async () => {
        if (!tag) return;

        try {
            // Llamar a la API para crear el evento en PostgreSQL
            const createdEvent = await medicalDynamicService.createEvent(tag.id, {
                fecha: date,
                hora: time,
                duracion: duration,
                data: formData
            });

            // Pasar el evento creado (con ID de la BD) al componente padre
            onSave(createdEvent);
            onClose();
        } catch (error) {
            console.error('Error creating event:', error);
            alert('Error al crear el evento. Por favor, intenta de nuevo.');
        }
    };

    if (!tag) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Nuevo: ${tag.name}`} size="md">
            <div className="space-y-4">
                {/* Standard Fields */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
                        <input
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Duración (minutos)</label>
                    <select
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                    >
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>1 hora</option>
                        <option value={90}>1.5 horas</option>
                        <option value={120}>2 horas</option>
                    </select>
                </div>

                <hr className="border-gray-200" />

                {/* Dynamic Fields */}
                {tag.fields.map((field) => (
                    <div key={field.id}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {field.name}
                        </label>

                        {field.type === 'select' ? (
                            <select
                                value={formData[field.id] || ''}
                                onChange={(e) => handleInputChange(field.id, e.target.value)}
                                className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                            >
                                <option value="">Seleccionar...</option>
                                {field.options?.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        ) : field.type === 'date' ? (
                            <input
                                type="date"
                                value={formData[field.id] || ''}
                                onChange={(e) => handleInputChange(field.id, e.target.value)}
                                className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                            />
                        ) : field.type === 'currency' ? (
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 sm:text-sm">$</span>
                                </div>
                                <input
                                    type="number"
                                    value={formData[field.id] || ''}
                                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                                    className="w-full pl-7 rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                                    placeholder="0.00"
                                />
                            </div>
                        ) : (
                            <input
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={formData[field.id] || ''}
                                onChange={(e) => handleInputChange(field.id, e.target.value)}
                                className="w-full rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                                placeholder={`Ingrese ${field.name.toLowerCase()}`}
                            />
                        )}
                    </div>
                ))}
            </div>

            <ModalFooter>
                <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                <Button onClick={handleSave} style={{ backgroundColor: tag.color, borderColor: tag.color }} className="text-white">
                    Crear {tag.name}
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default DynamicEventModal;
