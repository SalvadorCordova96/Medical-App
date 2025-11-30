import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle } from 'lucide-react';
import { Modal, ModalFooter } from '../../UI/Modal';
import Button from '../../UI/Button';
import { CustomTag, CustomTagField } from '../../../types/medical';
import { medicalDynamicService } from '../../../services/medicalDynamicService';

interface TagBuilderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (tag: CustomTag) => void;
    initialData?: CustomTag | null;
}

const COLORS = [
    '#EF4444', // Red
    '#F97316', // Orange
    '#F59E0B', // Amber
    '#10B981', // Emerald
    '#06B6D4', // Cyan
    '#3B82F6', // Blue
    '#6366F1', // Indigo
    '#8B5CF6', // Violet
    '#EC4899', // Pink
    '#64748B', // Slate
];

const TagBuilderModal: React.FC<TagBuilderModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState(COLORS[3]); // Default Emerald
    const [fields, setFields] = useState<CustomTagField[]>([]);
    const [countInDashboard, setCountInDashboard] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setName(initialData.name);
                setColor(initialData.color);
                setFields(initialData.fields);
                setCountInDashboard(initialData.countInDashboard || false);
            } else {
                // Reset for new tag
                setName('');
                setColor(COLORS[3]);
                setFields([]);
                setCountInDashboard(false);
            }
        }
    }, [isOpen, initialData]);

    const addField = () => {
        const newField: CustomTagField = {
            id: crypto.randomUUID(),
            name: '',
            type: 'text',
            required: false,
            showInDashboard: false
        };
        setFields([...fields, newField]);
    };

    const updateField = (id: string, updates: Partial<CustomTagField>) => {
        setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f));
    };

    const removeField = (id: string) => {
        setFields(fields.filter(f => f.id !== id));
    };

    const handleSave = async () => {
        if (!name.trim()) return;

        try {
            let savedTag: CustomTag;

            const tagData = {
                name,
                color,
                fields,
                countInDashboard
            };

            if (initialData) {
                // Update existing tag
                // Note: You might need to implement updateTag in service if not already there
                // Assuming createTag handles upsert or we use a specific update method
                // For now, using createTag logic but ideally should be updateTag
                savedTag = await medicalDynamicService.updateTag(initialData.id, tagData);
            } else {
                // Create new tag
                savedTag = await medicalDynamicService.createTag(tagData);
            }

            onSave(savedTag);
            onClose();
        } catch (error) {
            console.error('Error saving tag:', error);
            alert('Error al guardar la etiqueta. Por favor, intenta de nuevo.');
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Editar Etiqueta" : "Crear Nueva Etiqueta"} size="lg">
            <div className="space-y-6">
                {/* Tag Name & Color */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la Etiqueta</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-lg border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                            placeholder="Ej: Recordatorio, Cirugía..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                        <div className="flex flex-wrap gap-2">
                            {COLORS.map((c) => (
                                <button
                                    key={c}
                                    onClick={() => setColor(c)}
                                    className={`w-8 h-8 rounded-full transition-all ${color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Fields Builder */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-medium text-gray-900">Campos Personalizados</h3>
                        <Button onClick={addField} size="sm" variant="outline" className="flex items-center gap-1">
                            <Plus size={16} /> Agregar Campo
                        </Button>
                    </div>

                    <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2">
                        {fields.length === 0 && (
                            <p className="text-gray-500 text-sm italic text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                No hay campos personalizados. Agrega uno para solicitar información extra.
                            </p>
                        )}

                        {fields.map((field) => (
                            <div key={field.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2">
                                <div className="flex items-start gap-3">
                                    <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <input
                                            type="text"
                                            value={field.name}
                                            onChange={(e) => updateField(field.id, { name: e.target.value })}
                                            placeholder="Nombre del campo (ej: Costo)"
                                            className="text-sm rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                                        />
                                        <select
                                            value={field.type}
                                            onChange={(e) => updateField(field.id, { type: e.target.value as any })}
                                            className="text-sm rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                                        >
                                            <option value="text">Texto Libre</option>
                                            <option value="select">Selección Múltiple</option>
                                            <option value="date">Fecha</option>
                                            <option value="number">Número</option>
                                            <option value="currency">Cantidad ($)</option>
                                            <option value="email">Email</option>
                                            <option value="textarea">Área de Texto</option>
                                        </select>
                                    </div>
                                    <button onClick={() => removeField(field.id)} className="text-gray-400 hover:text-red-500 p-1">
                                        <Trash2 size={18} />
                                    </button>
                                </div>

                                <div className="flex items-center justify-between">
                                    {field.type === 'select' && (
                                        <div className="flex-grow mr-4">
                                            <input
                                                type="text"
                                                placeholder="Opciones separadas por coma (ej: Alta, Media, Baja)"
                                                value={field.options?.join(', ') || ''}
                                                onChange={(e) => updateField(field.id, { options: e.target.value.split(',').map(s => s.trim()) })}
                                                className="w-full text-sm rounded-md border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
                                            />
                                        </div>
                                    )}

                                    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer ml-auto">
                                        <input
                                            type="checkbox"
                                            checked={field.showInDashboard || false}
                                            onChange={(e) => updateField(field.id, { showInDashboard: e.target.checked })}
                                            className="rounded text-emerald-600 focus:ring-emerald-500"
                                        />
                                        Reflejar en Dashboard
                                    </label>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Dashboard Count Option */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex items-center gap-3">
                    <input
                        type="checkbox"
                        id="countInDashboard"
                        checked={countInDashboard}
                        onChange={(e) => setCountInDashboard(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 h-5 w-5"
                    />
                    <label htmlFor="countInDashboard" className="text-sm text-blue-800 font-medium cursor-pointer">
                        ¿Deseas que el total de citas de esta etiqueta se muestre en el Dashboard?
                    </label>
                </div>
            </div>

            <ModalFooter>
                <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                <Button onClick={handleSave} disabled={!name.trim()}>
                    {initialData ? 'Guardar Cambios' : 'Crear Etiqueta'}
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default TagBuilderModal;
