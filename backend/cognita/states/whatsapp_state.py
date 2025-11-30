"""
WhatsApp State - Esquema de Estado para Gestión de WhatsApp
Define estructuras de datos para mensajes, comandos y estado de WhatsApp
"""

from typing import TypedDict, List, Dict, Any, Optional
from enum import Enum


class WhatsAppMessageStatus(Enum):
    """Estados de un mensaje de WhatsApp"""
    RECEIVED = "received"
    PROCESSED = "processed"
    ERROR = "error"
    PENDING_RESPONSE = "pending_response"
    RESPONDED = "responded"


class WhatsAppCommandType(Enum):
    """Tipos de comandos de WhatsApp"""
    RESPONDER = "responder"
    ENVIAR = "enviar"
    REVERSAR = "reversar"
    AUTO = "auto"
    CHATS = "chats"
    AYUDA = "ayuda"


class WhatsAppContact(TypedDict):
    """Información de un contacto de WhatsApp"""
    name: str  # Nombre guardado
    pushname: Optional[str]  # Nombre de pantalla
    number: str  # Número de teléfono
    is_business: bool  # Si es cuenta business


class WhatsAppMessage(TypedDict):
    """Estructura de un mensaje de WhatsApp"""
    id: str
    from_number: str
    body: str
    timestamp: str
    contact: WhatsAppContact
    status: WhatsAppMessageStatus


class WhatsAppNotification(TypedDict):
    """Notificación para el usuario"""
    type: str
    message_id: str
    from_number: str
    contact_name: str
    body: str
    timestamp: str
    notification_text: str


class WhatsAppAutoResponse(TypedDict):
    """Respuesta automática generada"""
    response_text: str
    from_number: str
    generated_at: str
    type: str  # "auto_response" o "auto_response_fallback"


class WhatsAppCommand(TypedDict):
    """Comando del usuario para WhatsApp"""
    type: str  # Tipo de comando
    command: str  # Comando completo
    # Parámetros específicos según el tipo
    message_id: Optional[str]  # Para comando responder
    response: Optional[str]  # Para comando responder
    number: Optional[str]  # Para comando enviar
    message: Optional[str]  # Para comando enviar
    identifier: Optional[str]  # Para comando reversar
    action: Optional[str]  # Para comando auto (on/off)


class WhatsAppProcessedMessage(TypedDict):
    """Mensaje procesado por el agente"""
    message_id: str
    from_number: str
    contact_name: str
    body: str
    timestamp: str
    notification: WhatsAppNotification
    auto_response: Optional[WhatsAppAutoResponse]
    status: str


class WhatsAppProcessedCommand(TypedDict):
    """Comando procesado por el agente"""
    type: str
    message: str
    status: str
    # Datos específicos según el tipo
    message_id: Optional[str]
    response_text: Optional[str]
    number: Optional[str]
    message_text: Optional[str]
    identifier: Optional[str]


class WhatsAppStateFields(TypedDict):
    """
    Campos específicos de WhatsApp en el estado del sistema
    Se integrarán al CognitaState principal
    """
    whatsapp_messages: List[Dict[str, Any]]  # Mensajes entrantes (raw)
    whatsapp_processed_messages: List[WhatsAppProcessedMessage]  # Mensajes procesados
    whatsapp_user_commands: List[WhatsAppCommand]  # Comandos del usuario
    whatsapp_processed_commands: List[WhatsAppProcessedCommand]  # Comandos procesados
    whatsapp_active_chat: Optional[str]  # Chat activo actual
    whatsapp_auto_response_enabled: bool  # Si auto-respuesta está activa
    whatsapp_pending_responses: List[Dict[str, Any]]  # Respuestas pendientes de envío


class WhatsAppConfig(TypedDict):
    """Configuración del agente WhatsApp"""
    auto_response_enabled: bool
    blocked_numbers: List[str]  # Números bloqueados
    ignored_groups: bool  # Si ignorar mensajes de grupos
    session_path: str  # Ruta para guardar sesión
    timeout_seconds: int  # Timeout para respuestas automáticas


class WhatsAppConversation(TypedDict):
    """Conversación con un contacto"""
    contact_number: str
    contact_name: str
    messages: List[WhatsAppMessage]
    last_updated: str
    unread_count: int


class WhatsAppStateManager:
    """
    Gestor de estado específico para WhatsApp
    """

    @staticmethod
    def create_empty_whatsapp_state() -> WhatsAppStateFields:
        """
        Crea un estado vacío para WhatsApp
        """
        return WhatsAppStateFields(
            whatsapp_messages=[],
            whatsapp_processed_messages=[],
            whatsapp_user_commands=[],
            whatsapp_processed_commands=[],
            whatsapp_active_chat=None,
            whatsapp_auto_response_enabled=True,
            whatsapp_pending_responses=[]
        )

    @staticmethod
    def add_message_to_state(
        state: WhatsAppStateFields,
        message: WhatsAppMessage
    ) -> WhatsAppStateFields:
        """
        Agrega un mensaje al estado
        """
        state["whatsapp_messages"].append(message)
        return state

    @staticmethod
    def add_command_to_state(
        state: WhatsAppStateFields,
        command: WhatsAppCommand
    ) -> WhatsAppStateFields:
        """
        Agrega un comando al estado
        """
        state["whatsapp_user_commands"].append(command)
        return state

    @staticmethod
    def clear_processed_items(state: WhatsAppStateFields) -> WhatsAppStateFields:
        """
        Limpia mensajes y comandos procesados
        """
        state["whatsapp_messages"] = []
        state["whatsapp_user_commands"] = []
        return state

    @staticmethod
    def get_active_chat_summary(state: WhatsAppStateFields) -> Dict[str, Any]:
        """
        Obtiene resumen del chat activo
        """
        active_chat = state.get("whatsapp_active_chat")
        if not active_chat:
            return {"active": False}

        return {
            "active": True,
            "contact": active_chat,
            "pending_responses": len(state.get("whatsapp_pending_responses", []))
        }

    @staticmethod
    def toggle_auto_response(state: WhatsAppStateFields, enabled: bool) -> WhatsAppStateFields:
        """
        Activa/desactiva auto-respuesta
        """
        state["whatsapp_auto_response_enabled"] = enabled
        return state


# Exportaciones
__all__ = [
    "WhatsAppMessageStatus",
    "WhatsAppCommandType",
    "WhatsAppContact",
    "WhatsAppMessage",
    "WhatsAppNotification",
    "WhatsAppAutoResponse",
    "WhatsAppCommand",
    "WhatsAppProcessedMessage",
    "WhatsAppProcessedCommand",
    "WhatsAppStateFields",
    "WhatsAppConfig",
    "WhatsAppConversation",
    "WhatsAppStateManager",
]
