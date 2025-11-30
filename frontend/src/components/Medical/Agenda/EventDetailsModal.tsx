import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Calendar, Clock, Save, X, Check } from 'lucide-react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { CustomEvent, CustomTag } from '../../../types/medical';
import { medicalDynamicService } from '../../../services/medicalDynamicService';

interface EventDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    event: CustomEvent | null;
    tag: CustomTag | null;
    onDelete: (eventId: number | string) => void;
    onUpdate: (event: CustomEvent) => void;
}

const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
    isOpen,
    onClose,
    event,
    tag,
    onDelete,
    onUpdate
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<any>({});
    const [loading, setLoading] = useState(false);

    // Reset state when modal opens or event changes
    useEffect(() => {
        if (isOpen && event) {
            setIsEditing(false);
            setFormData({
                fecha: event.fecha,
                hora: event.hora,
                duracion: event.duracion,
                data: { ...event.data }
            });
        }
    }, [isOpen, event]);

    if (!event || !tag) return null;

    const handleDelete = () => {
        if (window.confirm('¿Estás seguro de que deseas eliminar este evento?')) {
            onDelete(event.id);
            onClose();
        }
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const numericEventId = typeof event.id === 'string' ? parseInt(event.id, 10) : event.id;

            const updatedEvent = await medicalDynamicService.updateEvent(tag.id, numericEventId, {
                fecha: formData.fecha,
                hora: formData.hora,
                duracion: Number(formData.duracion),
                data: formData.data
            });

            onUpdate(updatedEvent);
            setIsEditing(false);
        } catch (error) {
            console.error('Error updating event:', error);
            alert('Error al actualizar el evento');
        } finally {
            setLoading(false);
        }
    };

    const handleDataChange = (fieldId: string, value: any) => {
        setFormData({
            ...formData,
            data: {
                ...formData.data,
                [fieldId]: value
            }
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? `Editar ${tag.name}` : tag.name} size="md">
            <div className="space-y-6">
                {/* Header Info / Edit Form */}
                <div className="flex items-start gap-4 p-4 rounded-lg bg-gray-50 border border-gray-100">
                    <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-sm flex-shrink-0"
                        style={{ backgroundColor: tag.color }}
                    >
                        {tag.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-grow w-full">
                        {!isEditing ? (
                            // VIEW MODE HEADER
                            <div>
                                <h3 className="font-semibold text-lg text-gray-900">{tag.name}</h3>
                                <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                                    <span className="flex items-center gap-1">
                                        <Calendar size={14} /> {event.fecha}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Clock size={14} /> {event.hora} ({event.duracion} min)
                                    </span>
                                </div>
                            </div>
                        ) : (
                            // EDIT MODE HEADER FIELDS
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Fecha</label>
                                    <input
                                        type="date"
                                        value={formData.fecha}
                                        onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                                        className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Hora</label>
                                    <input
                                        type="time"
                                        value={formData.hora}
                                        onChange={(e) => setFormData({ ...formData, hora: e.target.value })}
                                        className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Duración (min)</label>
                                    <input
                                        type="number"
                                        value={formData.duracion}
                                        onChange={(e) => setFormData({ ...formData, duracion: parseInt(e.target.value) })}
                                        className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Custom Fields Data */}
                <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider border-b pb-2">
                        {isEditing ? 'Editar Detalles' : 'Detalles'}
                    </h4>

                    <div className="grid grid-cols-1 gap-4">
                        {tag.fields.map((field) => (
                            <div key={field.id} className="group">
                                <label className="block text-xs font-medium text-gray-400 mb-1">
                                    {field.name}
                                    {field.required && <span className="text-red-500 ml-1">*</span>}
                                </label>

                                {!isEditing ? (
                                    // VIEW MODE FIELD
                                    <div className="text-gray-800 font-medium">
                                        {field.type === 'currency' && event.data[field.id] ? (
                                            new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(event.data[field.id]))
                                        ) : (
                                            event.data[field.id] || <span className="text-gray-300 italic">Sin especificar</span>
                                        )}
                                    </div>
                                ) : (
                                    // EDIT MODE FIELD
                                    <div>
                                        {field.type === 'text' || field.type === 'number' || field.type === 'email' ? (
                                            <input
                                                type={field.type}
                                                value={formData.data[field.id] || ''}
                                                onChange={(e) => handleDataChange(field.id, e.target.value)}
                                                className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                                required={field.required}
                                            />
                                        ) : field.type === 'textarea' ? (
                                            <textarea
                                                value={formData.data[field.id] || ''}
                                                onChange={(e) => handleDataChange(field.id, e.target.value)}
                                                className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                                rows={3}
                                            />
                                        ) : (
                                            <input
                                                type="text"
                                                value={formData.data[field.id] || ''}
                                                onChange={(e) => handleDataChange(field.id, e.target.value)}
                                                className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <ModalFooter className="justify-between">
                {!isEditing ? (
                    <>
                        <Button
                            variant="outline"
                            onClick={handleDelete}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200"
                        >
                            <Trash2 size={18} className="mr-2" /> Eliminar
                        </Button>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                            <Button
                                variant="primary"
                                onClick={() => setIsEditing(true)}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                <Edit2 size={18} className="mr-2" /> Editar
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        <Button
                            variant="ghost"
                            onClick={() => setIsEditing(false)}
                            className="text-gray-500"
                        >
                            <X size={18} className="mr-2" /> Cancelar
                        </Button>
                        <div className="flex gap-2">
                            <Button
                                variant="primary"
                                onClick={handleSave}
                                disabled={loading}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                {loading ? 'Guardando...' : (
                                    <>
                                        <Save size={18} className="mr-2" /> Guardar Cambios
                                    </>
                                )}
                            </Button>
                        </div>
                    </>
                )}
            </ModalFooter>
        </Modal>
    );
};

export default EventDetailsModal;
