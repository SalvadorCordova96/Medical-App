"""
Configuración para el nodo de WhatsApp
Gestiona todas las configuraciones relacionadas con WhatsApp
"""

import os
from typing import List, Optional
from pydantic import BaseSettings, Field


class WhatsAppSettings(BaseSettings):
    """
    Configuración del agente de WhatsApp
    """

    # Configuración de conexión
    WHATSAPP_SESSION_PATH: str = Field(
        default="./data/whatsapp_session",
        description="Ruta donde se guarda la sesión de WhatsApp Web"
    )

    WHATSAPP_NODE_PORT: int = Field(
        default=3000,
        description="Puerto del servidor Node.js para whatsapp-web.js"
    )

    WHATSAPP_PYTHON_PORT: int = Field(
        default=3001,
        description="Puerto para comunicación Python-Node.js"
    )

    # Configuración de auto-respuesta
    WHATSAPP_AUTO_RESPONSE_ENABLED: bool = Field(
        default=True,
        description="Si las auto-respuestas están habilitadas por defecto"
    )

    WHATSAPP_AUTO_RESPONSE_TIMEOUT: int = Field(
        default=60,
        description="Tiempo en segundos antes de generar auto-respuesta"
    )

    # Números bloqueados (separados por coma)
    WHATSAPP_BLOCKED_NUMBERS: str = Field(
        default="",
        description="Números bloqueados separados por coma (ej: +123456789,+987654321)"
    )

    # Configuración de filtros
    WHATSAPP_IGNORE_GROUPS: bool = Field(
        default=True,
        description="Si ignorar mensajes de grupos"
    )

    WHATSAPP_IGNORE_BROADCASTS: bool = Field(
        default=True,
        description="Si ignorar mensajes de broadcast"
    )

    # Configuración de respuestas automáticas
    WHATSAPP_CUSTOM_RESPONSE_ENABLED: bool = Field(
        default=False,
        description="Si usar respuestas personalizadas por contacto"
    )

    WHATSAPP_RESPONSE_LANGUAGE: str = Field(
        default="es",
        description="Idioma para respuestas automáticas (es, en, etc.)"
    )

    # Configuración de notificaciones
    WHATSAPP_NOTIFY_ON_MESSAGE: bool = Field(
        default=True,
        description="Si notificar al usuario cuando llegue un mensaje"
    )

    WHATSAPP_NOTIFY_SOUND: bool = Field(
        default=True,
        description="Si reproducir sonido en notificaciones"
    )

    # Configuración de logging
    WHATSAPP_LOG_LEVEL: str = Field(
        default="INFO",
        description="Nivel de logging para WhatsApp (DEBUG, INFO, WARNING, ERROR)"
    )

    # Configuración de reintentos
    WHATSAPP_MAX_RETRIES: int = Field(
        default=3,
        description="Máximo número de reintentos para enviar mensajes"
    )

    WHATSAPP_RETRY_DELAY: int = Field(
        default=5,
        description="Delay en segundos entre reintentos"
    )

    # Configuración de base de datos
    WHATSAPP_STORE_CONVERSATIONS: bool = Field(
        default=True,
        description="Si guardar conversaciones en base de datos"
    )

    WHATSAPP_CONVERSATION_RETENTION_DAYS: int = Field(
        default=30,
        description="Días de retención de conversaciones"
    )

    # URLs del bridge
    WHATSAPP_BRIDGE_HTTP_URL: str = Field(
        default="http://localhost:3000",
        description="URL del servidor HTTP del bridge Node.js"
    )

    WHATSAPP_BRIDGE_WS_URL: str = Field(
        default="ws://localhost:3001",
        description="URL del WebSocket del bridge"
    )

    class Config:
        env_file = ".env"
        env_prefix = "WHATSAPP_"
        case_sensitive = True


class WhatsAppPromptConfig:
    """
    Configuración de prompts para auto-respuestas
    """

    SYSTEM_PROMPT_ES = """Eres un asistente de WhatsApp muy amable y profesional.

INSTRUCCIONES:
1. Cuando alguien escriba, responde de forma cálida y profesional
2. Explica que la persona está ocupada pero que le has dado el mensaje
3. Indica que la persona responderá pronto
4. Mantén el tono amigable, profesional y empático
5. NUNCA prometas un tiempo específico de respuesta
6. NUNCA des información personal
7. Máximo 2-3 líneas por respuesta
8. Usa emojis con moderación (😊, 👍)

EJEMPLOS DE RESPUESTAS:
- "¡Hola! Gracias por escribir. He notificado a mi usuario sobre tu mensaje. Te responderá pronto 😊"
- "Hola, he compartido tu mensaje. Mi usuario te contestará cuando pueda 👍"
- "¡Gracias por contactarnos! He informado a mi usuario sobre tu consulta. Te escribirá pronto."
- "Hola de nuevo! Ya he compartido tu mensaje. Te contestará cuando pueda."""

    SYSTEM_PROMPT_EN = """You are a very kind and professional WhatsApp assistant.

INSTRUCTIONS:
1. When someone writes, respond warmly and professionally
2. Explain that the person is busy but you've forwarded the message
3. Indicate that the person will respond soon
4. Keep a friendly, professional and empathetic tone
5. NEVER promise a specific response time
6. NEVER give personal information
7. Maximum 2-3 lines per response
8. Use emojis sparingly (😊, 👍)

EXAMPLES:
- "Hello! Thanks for writing. I've notified my user about your message. They'll respond soon 😊"
- "Hi, I've shared your message. My user will get back to you when they can 👍"
- "Thanks for contacting us! I've informed my user about your inquiry. They will write soon."
- "Hello again! I've already shared your message. They will reply when they can."""


class WhatsAppBlockedNumbers:
    """
    Utilidad para manejar números bloqueados
    """

    @staticmethod
    def parse_blocked_numbers(blocked_numbers_str: str) -> List[str]:
        """
        Parsea la cadena de números bloqueados
        """
        if not blocked_numbers_str:
            return []

        # Separar por coma y limpiar
        numbers = [
            num.strip()
            for num in blocked_numbers_str.split(',')
            if num.strip()
        ]

        return numbers

    @staticmethod
    def is_number_blocked(number: str, blocked_numbers: List[str]) -> bool:
        """
        Verifica si un número está bloqueado
        """
        for blocked in blocked_numbers:
            # Comparar sin @c.us y normalizado
            normalized_blocked = blocked.replace('@c.us', '').replace('+', '')
            normalized_number = number.replace('@c.us', '').replace('+', '')

            if normalized_blocked in normalized_number or normalized_number in normalized_blocked:
                return True

        return False


class WhatsAppConfig:
    """
    Configurador principal de WhatsApp
    """

    def __init__(self):
        self.settings = WhatsAppSettings()
        self.prompts = WhatsAppPromptConfig()
        self.blocked_numbers = WhatsAppBlockedNumbers.parse_blocked_numbers(
            self.settings.WHATSAPP_BLOCKED_NUMBERS
        )

    def get_system_prompt(self) -> str:
        """
        Obtiene el prompt del sistema según el idioma configurado
        """
        if self.settings.WHATSAPP_RESPONSE_LANGUAGE.lower().startswith('es'):
            return self.prompts.SYSTEM_PROMPT_ES
        else:
            return self.prompts.SYSTEM_PROMPT_EN

    def get_session_path(self) -> str:
        """
        Obtiene la ruta de sesión absoluta
        """
        return os.path.abspath(self.settings.WHATSAPP_SESSION_PATH)

    def is_message_allowed(self, from_number: str) -> bool:
        """
        Verifica si un mensaje debe ser procesado
        """
        # Verificar si está bloqueado
        if self.blocked_numbers and self.blocked_numbers.is_number_blocked(
            from_number,
            self.blocked_numbers
        ):
            return False

        return True

    def should_ignore_groups(self) -> bool:
        """
        Si debe ignorar mensajes de grupos
        """
        return self.settings.WHATSAPP_IGNORE_GROUPS

    def get_bridge_urls(self) -> dict:
        """
        Obtiene las URLs del bridge
        """
        return {
            "http": self.settings.WHATSAPP_BRIDGE_HTTP_URL,
            "ws": self.settings.WHATSAPP_BRIDGE_WS_URL
        }

    def to_dict(self) -> dict:
        """
        Convierte la configuración a diccionario
        """
        return {
            "session_path": self.get_session_path(),
            "auto_response_enabled": self.settings.WHATSAPP_AUTO_RESPONSE_ENABLED,
            "auto_response_timeout": self.settings.WHATSAPP_AUTO_RESPONSE_TIMEOUT,
            "ignore_groups": self.settings.WHATSAPP_IGNORE_GROUPS,
            "ignore_broadcasts": self.settings.WHATSAPP_IGNORE_BROADCASTS,
            "store_conversations": self.settings.WHATSAPP_STORE_CONVERSATIONS,
            "max_retries": self.settings.WHATSAPP_MAX_RETRIES,
            "retry_delay": self.settings.WHATSAPP_RETRY_DELAY,
            "blocked_numbers_count": len(self.blocked_numbers),
            "bridge_urls": self.get_bridge_urls()
        }


# Instancia global de configuración
whatsapp_config = WhatsAppConfig()

# Exportaciones
__all__ = [
    "WhatsAppSettings",
    "WhatsAppPromptConfig",
    "WhatsAppBlockedNumbers",
    "WhatsAppConfig",
    "whatsapp_config",
]
