/**
 * Medical Dynamic Service - Cliente API para etiquetas y eventos dinámicos
 * Maneja todas las llamadas HTTP al backend de medical dynamic
 */

import { CustomTag, CustomTagField, CustomEvent } from '../types/medical';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/api/v1/medical/dynamic';

export interface CreateTagRequest {
    name: string;
    color: string;
    fields: CustomTagField[];
}

export interface CreateEventRequest {
    fecha: string;
    hora: string;
    duracion: number;
    data: Record<string, any>;
}

// Tipo de respuesta del backend (con tag_id)
interface BackendCustomEvent {
    id: number;
    tag_id: string;
    fecha: string;
    hora: string;
    duracion: number;
    data: Record<string, any>;
    created_at?: string;
}

class MedicalDynamicService {

    // ==================== TAG ENDPOINTS ====================

    async createTag(tag: CreateTagRequest): Promise<CustomTag> {
        const response = await fetch(`${API_BASE_URL}/tags`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(tag),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    async getTags(): Promise<CustomTag[]> {
        const response = await fetch(`${API_BASE_URL}/tags`);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    async deleteTag(tagId: string): Promise<void> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }
    }

    async updateTag(tagId: string, tag: CreateTagRequest): Promise<CustomTag> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(tag),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        return response.json();
    }

    // ==================== EVENT ENDPOINTS ====================

    async createEvent(tagId: string, event: CreateEventRequest): Promise<CustomEvent> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}/events`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(event),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        const backendEvent: BackendCustomEvent = await response.json();

        // Convertir de backend format (tag_id) a frontend format (tagId)
        return {
            id: backendEvent.id,
            type: 'custom',
            tagId: backendEvent.tag_id,
            fecha: backendEvent.fecha,
            hora: backendEvent.hora,
            duracion: backendEvent.duracion,
            data: backendEvent.data
        };
    }

    async getEvents(tagId: string): Promise<CustomEvent[]> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}/events`);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        const responseData = await response.json();
        const backendEvents: BackendCustomEvent[] = responseData.events || [];

        // Convertir de backend format a frontend format
        return backendEvents.map(e => ({
            id: e.id,
            type: 'custom' as const,
            tagId: e.tag_id,
            fecha: e.fecha,
            hora: e.hora,
            duracion: e.duracion,
            data: e.data
        }));
    }

    async updateEvent(tagId: string, eventId: number, event: CreateEventRequest): Promise<CustomEvent> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}/events/${eventId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(event),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }

        const backendEvent: BackendCustomEvent = await response.json();

        return {
            id: backendEvent.id,
            type: 'custom',
            tagId: backendEvent.tag_id,
            fecha: backendEvent.fecha,
            hora: backendEvent.hora,
            duracion: backendEvent.duracion,
            data: backendEvent.data
        };
    }

    async deleteEvent(tagId: string, eventId: number): Promise<void> {
        const response = await fetch(`${API_BASE_URL}/tags/${tagId}/events/${eventId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
            throw new Error(error.detail || `Error ${response.status}`);
        }
    }
}

export const medicalDynamicService = new MedicalDynamicService();
