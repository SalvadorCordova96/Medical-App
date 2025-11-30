// Exportaciones del Asistente Médico CognitaAI
export { MedicalAssistant } from './MedicalAssistant';
export { MedicalTranscriptionDisplay } from './MedicalTranscriptionDisplay';
export { MedicalAssistantControls } from './MedicalAssistantControls';
export { AutoFillStatus } from './AutoFillStatus';
export { ConsultationStatus } from './ConsultationStatus';
export { MedicalAssistantDemo } from './MedicalAssistantDemo';

// Hooks personalizados
export { useMedicalAssistant } from '../../hooks/useMedicalAssistant';
export { useMedicalFormAssistant } from '../../hooks/useMedicalAssistant';
export { useMedicalNavigationAssistant } from '../../hooks/useMedicalAssistant';

// Servicios
export { MedicalAssistantLiveManager } from '../../services/medicalAssistantLiveManager';
export { medicalBackendService } from '../../services/medicalBackendService';

// Tipos
export type { MedicalAssistantConfig } from '../../services/medicalAssistantLiveManager';
export type { MedicalData, MedicalSyncResult, ConsultationData } from '../../services/medicalBackendService';
