"""
Medical History Database Models
Modelos de base de datos para historiales clínicos de pacientes
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# ============================================================================
# REQUEST MODELS (para crear/actualizar historiales)
# ============================================================================

class AntecedentesHeredofamiliares(BaseModel):
    """Antecedentes Heredofamiliares"""
    descripcion: Optional[str] = None
    hipertension: bool = False
    hipertension_inicio: Optional[str] = None
    hipertension_tratamiento: Optional[str] = None
    diabetes: bool = False
    diabetes_inicio: Optional[str] = None
    diabetes_tratamiento: Optional[str] = None
    cancer: bool = False
    cancer_inicio: Optional[str] = None
    cancer_tratamiento: Optional[str] = None
    enf_tiroideas: bool = False
    enf_tiroideas_inicio: Optional[str] = None
    enf_tiroideas_tratamiento: Optional[str] = None
    enf_cardiacas: bool = False
    enf_cardiacas_inicio: Optional[str] = None
    enf_cardiacas_tratamiento: Optional[str] = None
    otros: Optional[str] = None


class AntecedentesPatologicos(BaseModel):
    """Antecedentes Personales Patológicos"""
    tuberculosis: bool = False
    tuberculosis_inicio: Optional[str] = None
    tuberculosis_tratamiento: Optional[str] = None
    vih: bool = False
    vih_inicio: Optional[str] = None
    vih_tratamiento: Optional[str] = None
    hepatitis: bool = False
    hepatitis_inicio: Optional[str] = None
    hepatitis_tratamiento: Optional[str] = None
    otros: Optional[str] = None


class AntecedentesNoPatologicos(BaseModel):
    """Antecedentes Personales No Patológicos"""
    descripcion: Optional[str] = None
    dieta_restringida: Optional[str] = None
    suplementos: Optional[str] = None
    ejercicio: Optional[str] = None
    inmunizaciones_completas: Optional[bool] = None
    alcohol: Optional[str] = None
    toxicomanias: Optional[str] = None
    tabaquismo: Optional[str] = None


class AntecedentesGinecoObstetricos(BaseModel):
    """Antecedentes Gineco-Obstétricos"""
    no_aplica: bool = False
    descripcion: Optional[str] = None
    menarca: Optional[str] = None
    ritmo: Optional[str] = None
    fecha_ultima_menstruacion: Optional[str] = None
    gestas: Optional[int] = None
    partos: Optional[int] = None
    cesareas: Optional[int] = None
    abortos: Optional[int] = None
    anticonceptivo: Optional[str] = None


class MedicalHistoryCreate(BaseModel):
    """Modelo para crear un nuevo historial médico"""
    # Identificación
    paciente_nombre: str = Field(..., min_length=1, max_length=200)
    edad: int = Field(..., ge=0, le=150)
    sexo: str = Field(..., pattern="^[MF]$")
    fecha_nacimiento: str  # formato: YYYY-MM-DD
    estado_civil: Optional[str] = Field(None, max_length=50)
    domicilio: Optional[str] = Field(None, max_length=300)
    escolaridad: Optional[str] = Field(None, max_length=100)
    ocupacion: Optional[str] = Field(None, max_length=100)
    religion: Optional[str] = Field(None, max_length=50)
    como_supo: Optional[str] = Field(None, max_length=200)
    
    # Datos Relevantes
    alergias: bool = False
    alergias_descripcion: Optional[str] = Field(None, max_length=500)
    peso: Optional[float] = Field(None, ge=0, le=500)  # kg
    talla: Optional[float] = Field(None, ge=0, le=300)  # cm
    imc: Optional[float] = Field(None, ge=0, le=100)
    
    # Datos de Contacto
    telefono: Optional[str] = Field(None, max_length=20)
    correo: Optional[str] = Field(None, max_length=100)
    
    # Antecedentes (JSON)
    antecedentes_heredofamiliares: Optional[AntecedentesHeredofamiliares] = None
    antecedentes_patologicos: Optional[AntecedentesPatologicos] = None
    antecedentes_no_patologicos: Optional[AntecedentesNoPatologicos] = None
    antecedentes_gineco_obstetricos: Optional[AntecedentesGinecoObstetricos] = None
    
    # Consulta
    motivo_consulta: Optional[str] = Field(None, max_length=2000)
    diagnostico: Optional[str] = Field(None, max_length=500)
    tratamiento: Optional[str] = Field(None, max_length=2000)
    
    # Firmas
    firma_paciente: Optional[str] = Field(None, max_length=200)
    firma_profesional: Optional[str] = Field(None, max_length=200)


class MedicalHistoryUpdate(BaseModel):
    """Modelo para actualizar un historial médico existente"""
    # Todos los campos son opcionales para updates parciales
    paciente_nombre: Optional[str] = Field(None, min_length=1, max_length=200)
    edad: Optional[int] = Field(None, ge=0, le=150)
    sexo: Optional[str] = Field(None, pattern="^[MF]$")
    fecha_nacimiento: Optional[str] = None
    estado_civil: Optional[str] = Field(None, max_length=50)
    domicilio: Optional[str] = Field(None, max_length=300)
    escolaridad: Optional[str] = Field(None, max_length=100)
    ocupacion: Optional[str] = Field(None, max_length=100)
    religion: Optional[str] = Field(None, max_length=50)
    como_supo: Optional[str] = Field(None, max_length=200)
    alergias: Optional[bool] = None
    alergias_descripcion: Optional[str] = Field(None, max_length=500)
    peso: Optional[float] = Field(None, ge=0, le=500)
    talla: Optional[float] = Field(None, ge=0, le=300)
    imc: Optional[float] = Field(None, ge=0, le=100)
    telefono: Optional[str] = Field(None, max_length=20)
    correo: Optional[str] = Field(None, max_length=100)
    antecedentes_heredofamiliares: Optional[AntecedentesHeredofamiliares] = None
    antecedentes_patologicos: Optional[AntecedentesPatologicos] = None
    antecedentes_no_patologicos: Optional[AntecedentesNoPatologicos] = None
    antecedentes_gineco_obstetricos: Optional[AntecedentesGinecoObstetricos] = None
    motivo_consulta: Optional[str] = Field(None, max_length=2000)
    diagnostico: Optional[str] = Field(None, max_length=500)
    tratamiento: Optional[str] = Field(None, max_length=2000)
    firma_paciente: Optional[str] = Field(None, max_length=200)
    firma_profesional: Optional[str] = Field(None, max_length=200)


# ============================================================================
# RESPONSE MODELS (para devolver datos)
# ============================================================================

class MedicalHistoryResponse(BaseModel):
    """Modelo de respuesta para un historial médico"""
    id: int
    fecha_elaboracion: datetime
    paciente_nombre: str
    edad: int
    sexo: str
    fecha_nacimiento: str
    estado_civil: Optional[str]
    domicilio: Optional[str]
    escolaridad: Optional[str]
    ocupacion: Optional[str]
    religion: Optional[str]
    como_supo: Optional[str]
    alergias: bool
    alergias_descripcion: Optional[str]
    peso: Optional[float]
    talla: Optional[float]
    imc: Optional[float]
    telefono: Optional[str]
    correo: Optional[str]
    antecedentes_heredofamiliares: Optional[dict]
    antecedentes_patologicos: Optional[dict]
    antecedentes_no_patologicos: Optional[dict]
    antecedentes_gineco_obstetricos: Optional[dict]
    motivo_consulta: Optional[str]
    diagnostico: Optional[str]
    tratamiento: Optional[str]
    firma_paciente: Optional[str]
    firma_profesional: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MedicalHistoryListResponse(BaseModel):
    """Respuesta para listado de historiales con paginación"""
    items: list[MedicalHistoryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class MedicalHistoryStats(BaseModel):
    """Estadísticas de historiales médicos"""
    total_historiales: int
    historiales_hoy: int
    historiales_mes: int
    pacientes_con_alergias: int
    promedio_edad: float
    distribucion_sexo: dict
