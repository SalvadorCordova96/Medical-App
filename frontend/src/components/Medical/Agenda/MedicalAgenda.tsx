import React, { useState, useRef, useEffect } from 'react';
import {
    format,
    addWeeks,
    subWeeks,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isToday,
    parseISO
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
    ChevronLeft,
    ChevronRight,
    Calendar as CalendarIcon,
    Plus,
    GripHorizontal,
    PlusCircle,
    Trash2
} from 'lucide-react';
import Button from '../../UI/Button';
import AppointmentModal from './AppointmentModal';
import AgendarCitaModal from './AgendarCitaModal';
import PagoModal from './PagoModal';
import NewHistorialModal from './NewHistorialModal';
import RescheduleModal from './RescheduleModal';
import TagBuilderModal from './TagBuilderModal';
import DynamicEventModal from './DynamicEventModal';
import EventDetailsModal from './EventDetailsModal';
import { Appointment, CustomTag, CustomEvent, AgendaItem, PagoCreate } from '../../../types/medical';
import { medicalDynamicService } from '../../../services/medicalDynamicService';
import { medicalService } from '../../../services/medicalService';

// Helper function to get color based on appointment status
const getStatusHexColor = (status: string): string => {
    const statusColors: Record<string, string> = {
        'confirmada': '#10B981',    // green
        'pendiente': '#F59E0B',     // amber
        'cancelada': '#EF4444',     // red
        'completada': '#3B82F6',    // blue
        'reagendada': '#8B5CF6'     // purple
    };
    return statusColors[status.toLowerCase()] || '#6B7280'; // default gray
};


const MedicalAgenda: React.FC = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [customEvents, setCustomEvents] = useState<CustomEvent[]>([]);
    const [customTags, setCustomTags] = useState<CustomTag[]>([]);
    const [loading, setLoading] = useState(true);

    // Cargar etiquetas y citas desde la API al montar el componente
    useEffect(() => {
        const loadData = async () => {
            try {
                console.log('🔍 Cargando datos...');

                // 1. Cargar etiquetas
                const tags = await medicalDynamicService.getTags();
                console.log('✅ Etiquetas cargadas:', tags);
                setCustomTags(tags);

                // 2. Cargar citas estándar
                const standardAppointments = await medicalService.getAppointments();
                setAppointments(standardAppointments.items || []); // Asumiendo que devuelve { items: [], total: ... }
                console.log('✅ Citas estándar cargadas:', standardAppointments.items?.length);

                // 3. Cargar eventos para cada etiqueta
                const allEvents: CustomEvent[] = [];
                for (const tag of tags) {
                    const events = await medicalDynamicService.getEvents(tag.id);
                    // Asegurar que tagId esté presente (defensivo)
                    const eventsWithTag = events.map((e: any) => ({
                        ...e,
                        type: 'custom',
                        tagId: e.tagId || e.tag_id || tag.id
                    }));
                    allEvents.push(...eventsWithTag);
                }
                setCustomEvents(allEvents);
                console.log('✅ Eventos personalizados cargados:', allEvents.length);
            } catch (error) {
                console.error('❌ Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // ... (rest of the code)

    const [draggedItem, setDraggedItem] = useState<AgendaItem | null>(null);
    const [draggedTag, setDraggedTag] = useState<CustomTag | null>(null);

    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [showRescheduleModal, setShowRescheduleModal] = useState(false);

    // Custom Tags Modals
    const [showTagBuilder, setShowTagBuilder] = useState(false);
    const [showDynamicEventModal, setShowDynamicEventModal] = useState(false);
    const [showEventDetailsModal, setShowEventDetailsModal] = useState(false);

    const [selectedTag, setSelectedTag] = useState<CustomTag | null>(null);
    const [tagToEdit, setTagToEdit] = useState<CustomTag | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<CustomEvent | null>(null);

    // Nuevos modales para funcionalidad extendida
    const [showAgendarCitaModal, setShowAgendarCitaModal] = useState(false);
    const [showPagoModal, setShowPagoModal] = useState(false);
    const [showNewHistorialModal, setShowNewHistorialModal] = useState(false);
    const [appointmentForPago, setAppointmentForPago] = useState<Appointment | null>(null);
    const [historialPrefillData, setHistorialPrefillData] = useState<{ nombre?: string; telefono?: string; email?: string } | undefined>(undefined);

    // Estado para redimensionar
    const [resizing, setResizing] = useState<{ id: number | string, type: 'appointment' | 'custom', startY: number, startDuration: number } | null>(null);

    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

    // Configuración de la grilla
    const hours = Array.from({ length: 48 }, (_, i) => i * 0.5);
    const SLOT_HEIGHT = 48; // Altura base del slot
    const GAP = 1; // Gap del grid
    const PIXELS_PER_SLOT = SLOT_HEIGHT + GAP; // 49px
    const PIXELS_PER_MINUTE = PIXELS_PER_SLOT / 30; // ~1.633px por minuto

    // Manejo global del mouse para redimensionar
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!resizing) return;

            const deltaY = e.clientY - resizing.startY;
            const deltaMinutes = Math.round(deltaY / PIXELS_PER_MINUTE / 5) * 5; // Redondear a 5 min

            const newDuration = Math.max(15, resizing.startDuration + deltaMinutes); // Mínimo 15 min

            if (resizing.type === 'appointment') {
                setAppointments(prev => prev.map(apt =>
                    apt.id === resizing.id ? { ...apt, duracion: newDuration } : apt
                ));
            } else {
                setCustomEvents(prev => prev.map(evt =>
                    evt.id === resizing.id ? { ...evt, duracion: newDuration } : evt
                ));
            }
        };

        const handleMouseUp = (e: MouseEvent) => {
            if (resizing && resizing.type === 'custom') {
                const deltaY = e.clientY - resizing.startY;
                const deltaMinutes = Math.round(deltaY / PIXELS_PER_MINUTE / 5) * 5;
                const newDuration = Math.max(15, resizing.startDuration + deltaMinutes);

                // Encontrar el evento para obtener otros datos necesarios
                const event = customEvents.find(evt => evt.id === resizing.id);
                if (event) {
                    const numericEventId = typeof event.id === 'string' ? parseInt(event.id, 10) : event.id;
                    medicalDynamicService.updateEvent(event.tagId, numericEventId, {
                        fecha: event.fecha,
                        hora: event.hora,
                        duracion: newDuration,
                        data: event.data
                    }).catch(err => console.error('Error updating event duration:', err));
                }
            }
            setResizing(null);
            document.body.style.cursor = 'default';
        };

        if (resizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'ns-resize';
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'default';
        };
    }, [resizing]);

    const formatTime = (hour: number) => {
        const h = Math.floor(hour);
        const m = (hour % 1) * 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    const timeToPixels = (timeStr: string): number => {
        const [h, m] = timeStr.split(':').map(Number);
        const totalMinutes = h * 60 + m;
        return totalMinutes * PIXELS_PER_MINUTE;
    };

    const getItemsForDay = (day: Date) => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayAppointments = appointments.filter(apt => apt.fecha === dayStr);
        const dayEvents = customEvents.filter(evt => evt.fecha === dayStr);
        return [...dayAppointments, ...dayEvents];
    };

    // --- Drag & Drop Logic for Items (Appointments/Events) ---

    const handleDragStart = (e: React.DragEvent, item: AgendaItem) => {
        e.stopPropagation();
        setDraggedItem(item);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('type', 'item'); // Identify as item
        setTimeout(() => {
            const target = e.target as HTMLElement;
            target.style.opacity = '0.5';
        }, 0);
    };

    const handleDragEnd = (e: React.DragEvent) => {
        const target = e.target as HTMLElement;
        target.style.opacity = '1';
        setDraggedItem(null);
        setDraggedTag(null);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e: React.DragEvent, day: Date) => {
        e.preventDefault();
        if (!draggedItem) return;

        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const offsetY = e.clientY - rect.top;

        const totalMinutes = offsetY / PIXELS_PER_MINUTE;
        const roundedMinutes = Math.round(totalMinutes / 5) * 5;

        const hours = Math.floor(roundedMinutes / 60);
        const minutes = roundedMinutes % 60;

        if (hours >= 24) return;

        const newDate = format(day, 'yyyy-MM-dd');
        const newTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

        if ('paciente' in draggedItem) {
            // Es una cita
            setAppointments(prev => prev.map(apt =>
                apt.id === draggedItem.id
                    ? { ...apt, fecha: newDate, hora: newTime }
                    : apt
            ));
        } else {
            // Es un evento personalizado
            setCustomEvents(prev => prev.map(evt =>
                evt.id === draggedItem.id
                    ? { ...evt, fecha: newDate, hora: newTime }
                    : evt
            ));
        }

        setDraggedItem(null);

        // Persist changes to backend
        if ('paciente' in draggedItem) {
            // TODO: Add persistence for appointments if needed (not requested yet)
        } else {
            const event = draggedItem as CustomEvent;
            const numericEventId = typeof event.id === 'string' ? parseInt(event.id, 10) : event.id;

            medicalDynamicService.updateEvent(event.tagId, numericEventId, {
                fecha: newDate,
                hora: newTime,
                duracion: event.duracion,
                data: event.data
            }).catch(err => {
                console.error('Error updating event position:', err);
                // Revert state on error (optional, but good practice)
                // For now just logging
            });
        }
    };

    // --- Drag & Drop Logic for Tags ---

    const handleTagDragStart = (e: React.DragEvent, tag: CustomTag) => {
        e.stopPropagation();
        setDraggedTag(tag);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('type', 'tag'); // Identify as tag
        setTimeout(() => {
            const target = e.target as HTMLElement;
            target.style.opacity = '0.5';
        }, 0);
    };

    // --- Trash Drop Logic ---

    const handleTrashDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('type');

        if (type === 'item' && draggedItem) {
            const isAppointment = 'paciente' in draggedItem;
            const confirmMsg = isAppointment
                ? '¿Estás seguro de que deseas eliminar esta cita?'
                : '¿Estás seguro de que deseas eliminar este evento?';

            if (window.confirm(confirmMsg)) {
                if (isAppointment) {
                    setAppointments(prev => prev.filter(a => a.id !== draggedItem.id));
                } else {
                    setCustomEvents(prev => prev.filter(e => e.id !== draggedItem.id));
                }
            }
        } else if (type === 'tag' && draggedTag) {
            if (window.confirm(`¿Eliminar la etiqueta "${draggedTag.name}"? Los eventos creados con ella permanecerán.`)) {
                setCustomTags(prev => prev.filter(t => t.id !== draggedTag.id));
            }
        }

        setDraggedItem(null);
        setDraggedTag(null);
    };

    const handleTrashDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        e.currentTarget.classList.add('scale-110', 'text-red-600');
    };

    const handleTrashDragLeave = (e: React.DragEvent) => {
        e.currentTarget.classList.remove('scale-110', 'text-red-600');
    };

    // --- Interaction Logic ---

    const startResizing = (e: React.MouseEvent, item: AgendaItem) => {
        e.stopPropagation();
        e.preventDefault();
        setResizing({
            id: item.id!,
            type: 'paciente' in item ? 'appointment' : 'custom',
            startY: e.clientY,
            startDuration: item.duracion || 30
        });
    };

    const handleItemClick = (item: AgendaItem) => {
        if (!resizing) {
            if ('paciente' in item) {
                setSelectedAppointment(item as Appointment);
                setShowModal(true);
            } else {
                const event = item as CustomEvent;
                const tag = customTags.find(t => t.id === event.tagId);
                if (tag) {
                    setSelectedEvent(event);
                    setSelectedTag(tag);
                    setShowEventDetailsModal(true);
                }
            }
        }
    };

    const handleStatusChange = async (id: number, status: string) => {
        try {
            // Actualizar en backend (cuando esté disponible)
            // await medicalService.updateAppointment(id, { estado: status });

            // Actualizar estado local
            setAppointments(prev => prev.map(apt =>
                apt.id === id ? { ...apt, estado: status.toLowerCase() } : apt
            ));

            console.log(`✅ Estado de cita ${id} actualizado a: ${status}`);
        } catch (error) {
            console.error('❌ Error al actualizar estado:', error);
            alert('Error al actualizar el estado de la cita');
        }
    };

    // Handler para crear nueva cita
    const handleCreateAppointment = async (appointmentData: Appointment) => {
        try {
            // Crear en backend
            const created = await medicalService.createAppointment(appointmentData);

            // Actualizar estado local
            setAppointments(prev => [...prev, created]);

            // Cerrar modal
            setShowAgendarCitaModal(false);

            console.log('✅ Cita creada exitosamente:', created);
            alert('Cita agendada correctamente');
        } catch (error) {
            console.error('❌ Error al crear cita:', error);
            alert('Error al agendar la cita. Por favor, intenta de nuevo.');
        }
    };

    // Handler para abrir modal de pago
    const handleOpenPago = (appointment: Appointment) => {
        setAppointmentForPago(appointment);
        setShowPagoModal(true);
        setShowModal(false);
    };

    // Handler para registrar pago
    const handleCreatePago = async (pagoData: PagoCreate) => {
        try {
            // Crear pago en backend
            await medicalService.createPago(pagoData);

            // Recalcular adeudo si es pago de cita
            if (appointmentForPago && pagoData.appointment_id) {
                const nuevoAdeudo = (appointmentForPago.adeudo || 0) - pagoData.monto;
                setAppointments(prev => prev.map(apt =>
                    apt.id === appointmentForPago.id ? { ...apt, adeudo: Math.max(0, nuevoAdeudo) } : apt
                ));
            }

            // Cerrar modal
            setShowPagoModal(false);
            setAppointmentForPago(null);

            console.log('✅ Pago registrado exitosamente');
            alert('Pago registrado correctamente');
        } catch (error) {
            console.error('❌ Error al registrar pago:', error);
            alert('Error al registrar el pago. Por favor, intenta de nuevo.');
        }
    };

    // Handler para abrir modal de historial (desde "En proceso")
    const handleOpenHistorial = (prefillData: { nombre: string; telefono?: string; email?: string }) => {
        setHistorialPrefillData(prefillData);
        setShowNewHistorialModal(true);
    };

    // Handler cuando se crea exitosamente un historial
    const handleHistorialSuccess = () => {
        setShowNewHistorialModal(false);
        setHistorialPrefillData(undefined);
        console.log('✅ Historial médico creado exitosamente');
        alert('Historial médico creado correctamente');
    };

    const handleReschedule = (appointment: Appointment) => {
        setSelectedAppointment(appointment);
        setShowModal(false);
        setShowRescheduleModal(true);
    };

    const handleRescheduleConfirm = (appointmentId: number, newDate: string, newTime: string) => {
        setAppointments(prev => prev.map(apt =>
            apt.id === appointmentId ? { ...apt, fecha: newDate, hora: newTime, estado: 'confirmada' } : apt
        ));
        setShowRescheduleModal(false);
    };

    const handleSaveTag = (tag: CustomTag) => {
        if (tagToEdit) {
            setCustomTags(prev => prev.map(t => t.id === tag.id ? tag : t));
            setTagToEdit(null);
        } else {
            setCustomTags([...customTags, tag]);
        }
    };

    const handleEditTag = (e: React.MouseEvent, tag: CustomTag) => {
        e.stopPropagation();
        setTagToEdit(tag);
        setShowTagBuilder(true);
    };

    const handleTagClick = (tag: CustomTag) => {
        setSelectedTag(tag);
        setShowDynamicEventModal(true);
    };

    const handleSaveCustomEvent = (event: CustomEvent) => {
        if (event.tagId === 'default-appointment') {
            const newAppointment: Appointment = {
                id: Date.now(),
                fecha: event.fecha,
                hora: event.hora,
                duracion: event.duracion,
                paciente: event.data['paciente'],
                profesional: event.data['profesional'],
                motivo: event.data['motivo'],
                telefono: event.data['telefono'],
                monto: Number(event.data['monto']) || 0,
                estado: 'pendiente'
            };
            setAppointments([...appointments, newAppointment]);
        } else {
            setCustomEvents([...customEvents, event]);
        }
    };

    const handleDeleteCustomEvent = async (eventId: number | string) => {
        // Encontrar el evento para obtener su tagId
        const event = customEvents.find(e => e.id === eventId);
        if (!event) return;
        try {
            // Llamar a la API para eliminar el evento de PostgreSQL
            // Convertir eventId a number si es string
            const numericEventId = typeof eventId === 'string' ? parseInt(eventId, 10) : eventId;
            await medicalDynamicService.deleteEvent(event.tagId, numericEventId);

            // Actualizar estado local después de eliminar exitosamente
            setCustomEvents(prev => prev.filter(e => e.id !== eventId));
        } catch (error) {
            console.error('Error deleting event:', error);
            alert('Error al eliminar el evento. Por favor, intenta de nuevo.');
        }
    };

    const handleUpdateAppointment = (updated: Appointment) => {
        setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
    };

    const handleUpdateCustomEvent = (updated: CustomEvent) => {
        setCustomEvents(prev => prev.map(e => e.id === updated.id ? updated : e));
    };

    const handleBulkImport = async (items: any[], tagId: string) => {
        if (tagId === 'default-appointment') {
            // Importar citas
            const newAppointments = items.map(item => ({
                fecha: item.fecha || format(new Date(), 'yyyy-MM-dd'),
                hora: item.hora || '09:00',
                duracion: Number(item.duracion) || 30,
                paciente: item.paciente || 'Sin Nombre',
                profesional: item.profesional || '',
                motivo: item.motivo || '',
                telefono: item.telefono || '',
                monto: Number(item.monto) || 0,
                estado: 'pendiente'
            }));

            // Persistir cada cita
            const createdAppointments: Appointment[] = [];
            for (const apt of newAppointments) {
                try {
                    const created = await medicalService.createAppointment(apt);
                    createdAppointments.push(created);
                } catch (e) {
                    console.error("Error creating appointment during import", e);
                }
            }

            // Recargar todas las citas desde el backend para asegurar sincronización
            try {
                const refreshedAppointments = await medicalService.getAppointments();
                setAppointments(refreshedAppointments.items || []);
                alert(`Importación completada: ${createdAppointments.length} citas creadas.`);
            } catch (error) {
                console.error("Error reloading appointments after import", error);
                // Fallback: actualizar solo con las nuevas
                setAppointments(prev => [...prev, ...createdAppointments]);
                alert(`Importación completada: ${createdAppointments.length} citas creadas (usar F5 si no ves cambios).`);
            }
        } else {
            // Importar eventos personalizados
            const newEvents: CustomEvent[] = [];
            for (const item of items) {
                // Extraer campos estándar
                const { fecha, hora, duracion, ...data } = item;

                const newEvent: CustomEvent = {
                    id: Date.now() + Math.random(), // Temp ID, backend should assign real one
                    type: 'custom',
                    tagId,
                    fecha: fecha || format(new Date(), 'yyyy-MM-dd'),
                    hora: hora || '09:00',
                    duracion: Number(duracion) || 30,
                    data: data
                };

                try {
                    // Persistir uno por uno (idealmente sería un bulk insert)
                    // Nota: createEvent no devuelve el evento creado con ID en la interfaz actual, 
                    // pero asumimos que funciona. Si createEvent devuelve el evento, mejor.
                    // Por ahora actualizamos el estado local.
                    newEvents.push(newEvent);
                    await medicalDynamicService.createEvent(tagId, {
                        fecha: newEvent.fecha,
                        hora: newEvent.hora,
                        duracion: newEvent.duracion,
                        data: newEvent.data
                    });
                } catch (e) {
                    console.error("Error creating event during import", e);
                }
            }
            // Recargar eventos para obtener IDs reales o actualizar estado local
            // Para feedback inmediato, actualizamos localmente (aunque los IDs sean temporales)
            // Lo ideal sería recargar del backend.
            const updatedEvents = await medicalDynamicService.getEvents(tagId);
            setCustomEvents(prev => [...prev.filter(e => e.tagId !== tagId), ...updatedEvents]);
        }
        alert('Importación completada exitosamente.');
    };

    const handleDeleteItem = (item: AgendaItem) => {
        if (window.confirm('¿Estás seguro de que deseas eliminar este elemento?')) {
            if ('paciente' in item) {
                setAppointments(prev => prev.filter(a => a.id !== item.id));
            } else {
                setCustomEvents(prev => prev.filter(e => e.id !== item.id));
            }
        }
    };

    const calculateEndTime = (startTime: string, duration: number): string => {
        const [h, m] = startTime.split(':').map(Number);
        const totalMinutes = h * 60 + m + duration;
        const endHours = Math.floor(totalMinutes / 60);
        const endMinutes = totalMinutes % 60;
        return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow-md transition-colors duration-200">
                <div className="w-full py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <CalendarIcon className="w-6 h-6 text-emerald-500" />
                            Agenda Médica
                        </h1>

                        {/* Botón Agendar Cita */}
                        <button
                            onClick={() => setShowAgendarCitaModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105"
                        >
                            <Plus className="w-5 h-5" />
                            <span className="font-medium">Agendar Cita</span>
                        </button>
                    </div>

                    <div className="flex items-center space-x-4 overflow-x-auto pb-2 sm:pb-0">
                        {/* Custom Tags Buttons */}
                        {customTags.map(tag => (
                            <div key={tag.id} className="relative group">
                                <button
                                    draggable
                                    onDragStart={(e) => handleTagDragStart(e, tag)}
                                    onDragEnd={handleDragEnd}
                                    onClick={() => handleTagClick(tag)}
                                    className="px-3 py-1.5 rounded-full text-white text-sm font-medium shadow-sm hover:shadow-md transition-all whitespace-nowrap cursor-grab active:cursor-grabbing pr-8"
                                    style={{ backgroundColor: tag.color }}
                                >
                                    {tag.name}
                                </button>
                                <button
                                    onClick={(e) => handleEditTag(e, tag)}
                                    className="absolute right-1 top-1/2 -translate-y-1/2 p-0.5 rounded-full bg-white/20 hover:bg-white/40 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Editar etiqueta"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                                </button>
                            </div>
                        ))}

                        {/* Add Tag Button */}
                        <button
                            onClick={() => setShowTagBuilder(true)}
                            className="text-gray-400 hover:text-emerald-500 transition duration-150"
                            title="Crear nueva etiqueta"
                        >
                            <PlusCircle className="w-8 h-8" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-grow p-4 sm:p-6 lg:p-8 w-full h-full overflow-hidden flex flex-col">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden flex flex-col flex-1 transition-colors duration-200">

                    {/* Navigation Bar */}
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center bg-gray-50 dark:bg-gray-900 flex-shrink-0 transition-colors duration-200">
                        <div className="flex items-center space-x-2 mb-3 sm:mb-0">
                            <button onClick={() => setCurrentDate(subWeeks(currentDate, 1))} className="p-2 rounded-full hover:bg-white dark:hover:bg-gray-800 transition duration-150">
                                <ChevronLeft className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                            </button>
                            <span className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                Semana del {format(weekStart, 'd MMM', { locale: es })} - {format(weekEnd, 'd MMM, yyyy', { locale: es })}
                            </span>
                            <button onClick={() => setCurrentDate(addWeeks(currentDate, 1))} className="p-2 rounded-full hover:bg-white dark:hover:bg-gray-800 transition duration-150">
                                <ChevronRight className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                            </button>
                            <button onClick={() => setCurrentDate(new Date())} className="ml-4 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 px-3 py-1 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition duration-150">
                                Hoy
                            </button>

                            {/* Trash Drop Zone */}
                            <div
                                className="ml-4 p-2 rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-all duration-200 flex items-center justify-center w-10 h-10"
                                onDragOver={handleTrashDragOver}
                                onDragLeave={handleTrashDragLeave}
                                onDrop={handleTrashDrop}
                                title="Arrastra aquí para eliminar"
                            >
                                <Trash2 className="w-5 h-5" />
                            </div>

                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-grow overflow-auto relative bg-gray-200 dark:bg-gray-900">
                        <div className="w-full min-w-full relative">

                            {/* Header Row (Sticky) */}
                            <div className="sticky top-0 z-30 grid grid-cols-[50px_repeat(7,1fr)] bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
                                <div className="p-2 text-sm font-bold text-gray-700 dark:text-gray-300 text-center uppercase border-r border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">Hora</div>
                                {weekDays.map((day, idx) => (
                                    <div
                                        key={idx}
                                        className={`p-2 text-sm font-bold text-center uppercase border-r border-gray-100 dark:border-gray-700 ${isToday(day)
                                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 font-extrabold'
                                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                                            }`}
                                    >
                                        {format(day, 'EEE d', { locale: es })} {isToday(day) && '(HOY)'}
                                    </div>
                                ))}
                            </div>

                            {/* Main Grid Body */}
                            <div className="relative grid grid-cols-[50px_repeat(7,1fr)] bg-gray-200 dark:bg-gray-700 gap-px">

                                {/* Time Column */}
                                <div className="bg-white dark:bg-gray-800">
                                    {hours.map((hour) => (
                                        <div key={hour} className="h-[48px] border-b border-gray-100 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-400 text-right pr-2 flex items-center justify-end relative">
                                            <span className="-translate-y-1/2">{formatTime(hour)}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Day Columns */}
                                {weekDays.map((day, dayIdx) => (
                                    <div
                                        key={dayIdx}
                                        className={`relative bg-white dark:bg-gray-800 h-full ${isToday(day) ? 'bg-emerald-50/20 dark:bg-emerald-900/10' : ''}`}
                                        onDragOver={handleDragOver}
                                        onDrop={(e) => handleDrop(e, day)}
                                    >
                                        {/* Background Grid Lines */}
                                        {hours.map((hour) => (
                                            <div key={hour} className="h-[48px] border-b border-gray-100 dark:border-gray-700" />
                                        ))}



                                        {/* Items Layer */}
                                        {getItemsForDay(day).map((item, index) => {
                                            const isAppointment = 'paciente' in item;
                                            const topPx = timeToPixels(item.hora!);
                                            const heightPx = (item.duracion || 30) * PIXELS_PER_MINUTE;
                                            const endTime = calculateEndTime(item.hora!, item.duracion || 30);

                                            // Determine style based on type
                                            let bgClass = '';
                                            let title = '';
                                            let subtitle = '';
                                            let color = '';
                                            let uniqueKey = '';

                                            if (isAppointment) {
                                                const apt = item as Appointment;
                                                bgClass = ''; // We use inline styles for the gradient now
                                                color = getStatusHexColor(apt.estado);
                                                title = apt.paciente;
                                                subtitle = `${apt.hora} - ${endTime}`;
                                                uniqueKey = `apt-${apt.id}`;
                                            } else {
                                                const evt = item as CustomEvent;
                                                const tag = customTags.find(t => t.id === evt.tagId);
                                                color = tag?.color || '#3B82F6';
                                                bgClass = 'opacity-90 hover:opacity-100'; // Base opacity
                                                title = tag?.name || 'Evento';
                                                // Show first custom field value as subtitle if available
                                                const firstKey = Object.keys(evt.data)[0];
                                                subtitle = firstKey ? `${evt.data[firstKey]}` : `${evt.hora} - ${endTime}`;
                                                uniqueKey = `evt-${evt.tagId}-${evt.id}`;
                                            }

                                            // Fallback para asegurar unique key
                                            if (!uniqueKey || uniqueKey.includes('undefined')) {
                                                uniqueKey = `item-${dayIdx}-${item.hora}-${index}`;
                                            }

                                            return (
                                                <div
                                                    key={uniqueKey}
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, item)}
                                                    onDragEnd={handleDragEnd}
                                                    onClick={() => handleItemClick(item)}
                                                    className={`absolute left-1 right-1 rounded-lg border-l-[3px] p-2 shadow-sm hover:shadow-xl transition-all duration-300 group text-white overflow-hidden select-none ${bgClass} hover:-translate-y-0.5`}
                                                    style={{
                                                        top: `${topPx}px`,
                                                        height: `${heightPx}px`,
                                                        zIndex: 10,
                                                        cursor: 'grab',
                                                        background: `linear-gradient(135deg, ${color}, ${color}dd)`,
                                                        borderColor: 'rgba(255,255,255,0.3)',
                                                        boxShadow: `0 4px 6px -1px ${color}40, 0 2px 4px -1px ${color}20`
                                                    }}
                                                >
                                                    {/* Glass Shine Effect */}
                                                    <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                                                    <div className="relative z-10 flex flex-col h-full justify-center">
                                                        <div className="font-medium text-[10px] uppercase tracking-wide opacity-90 leading-tight mb-0.5 animate-slide-up-fade">
                                                            {title}
                                                        </div>
                                                        <div className="font-bold text-sm sm:text-base leading-none tracking-tight animate-slide-up-fade-delay drop-shadow-sm">
                                                            {subtitle}
                                                        </div>
                                                    </div>

                                                    {/* Resize Handle */}
                                                    <div
                                                        className="absolute bottom-0 left-0 right-0 h-3 cursor-ns-resize flex justify-center items-end opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/10 z-20"
                                                        onMouseDown={(e) => startResizing(e, item)}
                                                    >
                                                        <GripHorizontal className="w-3 h-3 text-white/70" />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main >

            <AppointmentModal
                appointment={selectedAppointment}
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                onStatusChange={handleStatusChange}
                onOpenPago={handleOpenPago}
                onOpenHistorial={handleOpenHistorial}
            />

            <AgendarCitaModal
                isOpen={showAgendarCitaModal}
                onClose={() => setShowAgendarCitaModal(false)}
                onSubmit={handleCreateAppointment}
            />

            <PagoModal
                isOpen={showPagoModal}
                onClose={() => {
                    setShowPagoModal(false);
                    setAppointmentForPago(null);
                }}
                onSubmit={handleCreatePago}
                appointment={appointmentForPago || undefined}
            />

            <NewHistorialModal
                isOpen={showNewHistorialModal}
                onClose={() => {
                    setShowNewHistorialModal(false);
                    setHistorialPrefillData(undefined);
                }}
                onSuccess={handleHistorialSuccess}
                prefillData={historialPrefillData}
            />

            <RescheduleModal
                appointment={selectedAppointment}
                isOpen={showRescheduleModal}
                onClose={() => setShowRescheduleModal(false)}
                onConfirm={handleRescheduleConfirm}
            />

            <TagBuilderModal
                isOpen={showTagBuilder}
                onClose={() => {
                    setShowTagBuilder(false);
                    setTagToEdit(null);
                }}
                onSave={handleSaveTag}
                initialData={tagToEdit}
            />

            <DynamicEventModal
                isOpen={showDynamicEventModal}
                onClose={() => setShowDynamicEventModal(false)}
                tag={selectedTag}
                onSave={handleSaveCustomEvent}
            />

            <EventDetailsModal
                isOpen={showEventDetailsModal}
                onClose={() => setShowEventDetailsModal(false)}
                event={selectedEvent}
                tag={selectedTag}
                onDelete={handleDeleteCustomEvent}
                onUpdate={handleUpdateCustomEvent}
            />
        </div >
    );
};

export default MedicalAgenda;
