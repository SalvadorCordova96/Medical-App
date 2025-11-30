import React, { useState, useEffect, useRef } from 'react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Trash2, Save, X, Download, Upload } from 'lucide-react';
import { Appointment, CustomTag, CustomEvent, AgendaItem } from '../../../types/medical';
import * as XLSX from 'xlsx';

interface AgendaListViewProps {
    tags: CustomTag[];
    appointments: Appointment[];
    customEvents: CustomEvent[];
    onUpdateAppointment: (updated: Appointment) => void;
    onUpdateCustomEvent: (updated: CustomEvent) => void;
    onDelete: (item: AgendaItem) => void;
    onImport: (items: any[], tagId: string) => void;
}

const AgendaListView: React.FC<AgendaListViewProps> = ({
    tags,
    appointments,
    customEvents,
    onUpdateAppointment,
    onUpdateCustomEvent,
    onDelete,
    onImport
}) => {
    const [activeTagId, setActiveTagId] = useState<string>(tags[0]?.id || '');
    const [editingId, setEditingId] = useState<string | number | null>(null);
    const [editValues, setEditValues] = useState<Record<string, any>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (tags.length > 0 && !activeTagId) {
            setActiveTagId(tags[0].id);
        }
    }, [tags, activeTagId]);

    const activeTag = tags.find(t => t.id === activeTagId);

    // Filter items based on active tag
    const items = activeTagId === 'default-appointment'
        ? appointments
        : customEvents.filter(e => (e.tagId || (e as any).tag_id) === activeTagId);

    // Helper to get value from item based on field ID
    const getValue = (item: AgendaItem, fieldId: string) => {
        if ('paciente' in item) {
            return (item as any)[fieldId];
        } else {
            return item.data[fieldId];
        }
    };

    // Helper to safely format date (handles Excel date numbers)
    const formatDate = (dateValue: any): string => {
        if (!dateValue) return '';

        // Si ya es un string en formato ISO, usarlo directamente
        if (typeof dateValue === 'string') {
            try {
                return format(parseISO(dateValue), 'dd MMM yyyy', { locale: es });
            } catch {
                return dateValue;
            }
        }

        // Si es un número (fecha de Excel), convertirlo
        if (typeof dateValue === 'number') {
            // Excel dates are days since 1900-01-01
            const excelEpoch = new Date(1900, 0, 1);
            const date = new Date(excelEpoch.getTime() + (dateValue - 2) * 24 * 60 * 60 * 1000);
            return format(date, 'dd MMM yyyy', { locale: es });
        }

        return String(dateValue);
    };

    const startEditing = (item: AgendaItem) => {
        setEditingId(item.id!);
        const values: Record<string, any> = {
            fecha: item.fecha,
            hora: item.hora,
            duracion: item.duracion
        };

        if (activeTag) {
            activeTag.fields.forEach(field => {
                values[field.id] = getValue(item, field.id);
            });
        }
        setEditValues(values);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditValues({});
    };

    const saveEditing = (originalItem: AgendaItem) => {
        if ('paciente' in originalItem) {
            const updated: Appointment = {
                ...originalItem,
                fecha: editValues.fecha,
                hora: editValues.hora,
                duracion: Number(editValues.duracion),
                paciente: editValues['paciente'],
                profesional: editValues['profesional'],
                motivo: editValues['motivo'],
                telefono: editValues['telefono'],
                monto: Number(editValues['monto']),
            };
            onUpdateAppointment(updated);
        } else {
            const updated: CustomEvent = {
                ...originalItem,
                fecha: editValues.fecha,
                hora: editValues.hora,
                duracion: Number(editValues.duracion),
                data: { ...originalItem.data }
            };

            activeTag?.fields.forEach(field => {
                updated.data[field.id] = editValues[field.id];
            });

            onUpdateCustomEvent(updated);
        }
        setEditingId(null);
        setEditValues({});
    };

    const handleInputChange = (field: string, value: any) => {
        setEditValues(prev => ({ ...prev, [field]: value }));
    };

    const handleDownloadTemplate = async () => {
        if (!activeTag) return;

        try {
            // Llamar al backend para generar y descargar el Excel
            const response = await fetch(`http://localhost:8000/api/v1/medical/dynamic/tags/${activeTag.id}/template`);

            if (!response.ok) {
                throw new Error('Error al descargar la plantilla');
            }

            // Obtener el blob del archivo
            const blob = await response.blob();

            // Crear URL y descargar
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `plantilla_${activeTag.name.toLowerCase().replace(/\s+/g, '_')}.xlsx`;
            document.body.appendChild(a);
            a.click();

            // Cleanup
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error descargando plantilla:', error);
            alert('Error al descargar la plantilla. Por favor, intenta de nuevo.');
        }
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !activeTag) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            const bstr = evt.target?.result;
            // Forzar cellDates para que las celdas tipo fecha se conviertan a objetos JS Date
            const wb = XLSX.read(bstr, { type: 'binary', cellDates: true, dateNF: 'yyyy-mm-dd' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            // raw:false formatea fechas según dateNF y strings normales se mantienen
            const data = XLSX.utils.sheet_to_json(ws, { raw: false, dateNF: 'yyyy-mm-dd' });

            if (data.length > 0) {
                // Si es la etiqueta por defecto, usar la función de importación general
                if (activeTag.id === 'default-appointment') {
                    onImport(data, activeTag.id);
                    // Reset input
                    if (fileInputRef.current) fileInputRef.current.value = '';
                    return;
                }

                try {
                    // Llamar al endpoint de importación inteligente
                    const response = await fetch(`http://localhost:8000/api/v1/medical/dynamic/tags/${activeTag.id}/import-smart`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(data),
                    });

                    if (!response.ok) {
                        throw new Error('Error en la importación');
                    }

                    const result = await response.json();

                    // Mostrar resultado al usuario
                    if (result.success) {
                        const method = result.method === 'llm' ? '🤖 LLM' : '⚡ Tradicional';
                        alert(`✅ Importación exitosa usando ${method}\n\n` +
                            `Importados: ${result.imported}\n` +
                            `Fallidos: ${result.failed}\n` +
                            (result.errors.length > 0 ? `\nErrores:\n${result.errors.map((e: any) => `- ${e.message}`).join('\n')}` : ''));

                        // Recargar eventos
                        window.location.reload();
                    } else {
                        alert(`❌ Error en la importación\n\n${result.errors.map((e: any) => e.message).join('\n')}`);
                    }
                } catch (error) {
                    console.error('Error en importación:', error);
                    alert('Error al importar datos. Por favor, intenta de nuevo.');
                }
            } else {
                alert('El archivo parece estar vacío.');
            }

            // Reset input
            if (fileInputRef.current) fileInputRef.current.value = '';
        };
        reader.readAsBinaryString(file);
    };

    if (!activeTag) return <div className="text-gray-500 dark:text-gray-400 p-4">No hay etiquetas definidas.</div>;

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden transition-colors duration-200">
            {/* Tabs Header */}
            <div className="flex flex-col sm:flex-row justify-between items-center border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-2 gap-2">
                <div className="flex overflow-x-auto gap-2 w-full sm:w-auto pb-2 sm:pb-0">
                    {tags.map(tag => (
                        <button
                            key={tag.id}
                            onClick={() => setActiveTagId(tag.id)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTagId === tag.id
                                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm ring-1 ring-gray-200 dark:ring-gray-700'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                        >
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                            {tag.name}
                        </button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={handleDownloadTemplate}
                        className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-md text-sm font-medium transition-colors"
                        title="Descargar plantilla Excel"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Plantilla</span>
                    </button>
                    <button
                        onClick={handleImportClick}
                        className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md text-sm font-medium transition-colors"
                        title="Importar datos desde Excel"
                    >
                        <Upload className="w-4 h-4" />
                        <span className="hidden sm:inline">Importar</span>
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".xlsx, .xls"
                        className="hidden"
                    />
                </div>
            </div>

            {/* Table Container */}
            <div className="flex-grow overflow-auto bg-white dark:bg-gray-800">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900 sticky top-0 z-10">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Fecha</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Hora</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Duración (min)</th>
                            {activeTag.fields.map(field => (
                                <th key={field.id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    {field.name}
                                </th>
                            ))}
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {items.map(item => {
                            const isEditing = editingId === item.id;

                            return (
                                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                    {/* Standard Fields */}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                                        {isEditing ? (
                                            <input
                                                type="date"
                                                value={editValues.fecha}
                                                onChange={e => handleInputChange('fecha', e.target.value)}
                                                className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                            />
                                        ) : (
                                            formatDate(item.fecha)
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                                        {isEditing ? (
                                            <input
                                                type="time"
                                                value={editValues.hora}
                                                onChange={e => handleInputChange('hora', e.target.value)}
                                                className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                            />
                                        ) : (
                                            item.hora
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                                        {isEditing ? (
                                            <input
                                                type="number"
                                                value={editValues.duracion}
                                                onChange={e => handleInputChange('duracion', e.target.value)}
                                                className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-20 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                            />
                                        ) : (
                                            `${item.duracion} min`
                                        )}
                                    </td>

                                    {/* Dynamic Fields */}
                                    {activeTag.fields.map(field => (
                                        <td key={field.id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                            {isEditing ? (
                                                field.type === 'select' ? (
                                                    <select
                                                        value={editValues[field.id] || ''}
                                                        onChange={e => handleInputChange(field.id, e.target.value)}
                                                        className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                                    >
                                                        <option value="">Seleccionar</option>
                                                        {field.options?.map(opt => (
                                                            <option key={opt} value={opt}>{opt}</option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <input
                                                        type={field.type === 'number' ? 'number' : 'text'}
                                                        value={editValues[field.id] || ''}
                                                        onChange={e => handleInputChange(field.id, e.target.value)}
                                                        className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                                    />
                                                )
                                            ) : (
                                                getValue(item, field.id)
                                            )}
                                        </td>
                                    ))}

                                    {/* Actions */}
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        {isEditing ? (
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => saveEditing(item)} className="text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300">
                                                    <Save className="w-5 h-5" />
                                                </button>
                                                <button onClick={cancelEditing} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => startEditing(item)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">
                                                    Editar
                                                </button>
                                                <button onClick={() => onDelete(item)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {items.length === 0 && (
                            <tr>
                                <td colSpan={4 + activeTag.fields.length} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                    No hay elementos en esta lista.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AgendaListView;
