/**
 * Medical History Types
 * Tipos TypeScript para historiales clínicos de pacientes
 */

// ============================================================================
// ANTECEDENTES
// ============================================================================

export interface AntecedentesHeredofamiliares {
  descripcion?: string;
  hipertension: boolean;
  hipertension_inicio?: string;
  hipertension_tratamiento?: string;
  diabetes: boolean;
  diabetes_inicio?: string;
  diabetes_tratamiento?: string;
  cancer: boolean;
  cancer_inicio?: string;
  cancer_tratamiento?: string;
  enf_tiroideas: boolean;
  enf_tiroideas_inicio?: string;
  enf_tiroideas_tratamiento?: string;
  enf_cardiacas: boolean;
  enf_cardiacas_inicio?: string;
  enf_cardiacas_tratamiento?: string;
  otros?: string;
}

export interface AntecedentesPatologicos {
  tuberculosis: boolean;
  tuberculosis_inicio?: string;
  tuberculosis_tratamiento?: string;
  vih: boolean;
  vih_inicio?: string;
  vih_tratamiento?: string;
  hepatitis: boolean;
  hepatitis_inicio?: string;
  hepatitis_tratamiento?: string;
  otros?: string;
}

export interface AntecedentesNoPatologicos {
  descripcion?: string;
  dieta_restringida?: string;
  suplementos?: string;
  ejercicio?: string;
  inmunizaciones_completas?: boolean;
  alcohol?: string;
  toxicomanias?: string;
  tabaquismo?: string;
}

export interface AntecedentesGinecoObstetricos {
  no_aplica: boolean;
  descripcion?: string;
  menarca?: string;
  ritmo?: string;
  fecha_ultima_menstruacion?: string;
  gestas?: number;
  partos?: number;
  cesareas?: number;
  abortos?: number;
  anticonceptivo?: string;
}

// ============================================================================
// HISTORIAL MÉDICO
// ============================================================================

export interface MedicalHistory {
  id?: number;
  fecha_elaboracion?: string;
  
  // Identificación
  paciente_nombre: string;
  edad: number;
  sexo: 'M' | 'F';
  fecha_nacimiento: string;
  estado_civil?: string;
  domicilio?: string;
  escolaridad?: string;
  ocupacion?: string;
  religion?: string;
  como_supo?: string;
  
  // Datos Relevantes
  alergias: boolean;
  alergias_descripcion?: string;
  peso?: number;
  talla?: number;
  imc?: number;
  
  // Datos de Contacto
  telefono?: string;
  correo?: string;
  
  // Antecedentes
  antecedentes_heredofamiliares?: AntecedentesHeredofamiliares;
  antecedentes_patologicos?: AntecedentesPatologicos;
  antecedentes_no_patologicos?: AntecedentesNoPatologicos;
  antecedentes_gineco_obstetricos?: AntecedentesGinecoObstetricos;
  
  // Consulta
  motivo_consulta?: string;
  diagnostico?: string;
  tratamiento?: string;
  
  // Firmas
  firma_paciente?: string;
  firma_profesional?: string;
  
  // Metadata
  created_at?: string;
  updated_at?: string;
}

export interface MedicalHistoryCreate extends Omit<MedicalHistory, 'id' | 'fecha_elaboracion' | 'created_at' | 'updated_at'> {}

export interface MedicalHistoryUpdate extends Partial<MedicalHistoryCreate> {}

export interface MedicalHistoryListResponse {
  items: MedicalHistory[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MedicalHistoryStats {
  total_historiales: number;
  historiales_hoy: number;
  historiales_mes: number;
  pacientes_con_alergias: number;
  promedio_edad: number;
  distribucion_sexo: {
    M: number;
    F: number;
  };
}

// ============================================================================
// PARÁMETROS DE BÚSQUEDA
// ============================================================================

export interface MedicalHistorySearchParams {
  page?: number;
  page_size?: number;
  search?: string;
  sexo?: 'M' | 'F';
  con_alergias?: boolean;
}
