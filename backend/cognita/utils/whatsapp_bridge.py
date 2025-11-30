"""
WhatsApp Bridge - Puente entre Python y whatsapp-web.js
Gestiona la conexión, eventos y comunicación bidireccional con WhatsApp Web
"""

import json
import logging
import os
import asyncio
from datetime import datetime
from typing import Dict, Any, List, Optional, Callable

logger = logging.getLogger(__name__)


class WhatsAppBridge:
    """
    Puente para comunicación con WhatsApp Web JS
    Maneja eventos de entrada y comandos de salida
    """

    def __init__(
        self,
        session_path: str = "./data/whatsapp_session",
        auto_response_default: bool = True
    ):
        self.session_path = session_path
        self.auto_response_enabled = auto_response_default
        self.client_connected = False
        self.event_queue = asyncio.Queue()
        self.command_handlers: Dict[str, Callable] = {}
        self.callbacks: Dict[str, List[Callable]] = {
            "message_received": [],
            "qr_code": [],
            "client_ready": [],
            "client_disconnected": []
        }

    async def initialize(self) -> bool:
        """
        Inicializa la conexión con WhatsApp Web
        """
        try:
            logger.info("Iniciando WhatsApp Bridge...")

            # Crear directorio de sesión si no existe
            os.makedirs(self.session_path, exist_ok=True)

            # Configurar manejadores de eventos
            self._setup_event_handlers()

            # Iniciar cliente (esto se haría vía puente con Node.js)
            await self._start_whatsapp_client()

            self.client_connected = True
            logger.info("✅ WhatsApp Bridge inicializado correctamente")
            return True

        except Exception as e:
            logger.error(f"❌ Error inicializando WhatsApp Bridge: {e}")
            return False

    async def shutdown(self):
        """
        Cierra la conexión con WhatsApp
        """
        try:
            logger.info("Cerrando WhatsApp Bridge...")
            self.client_connected = False
            await self._stop_whatsapp_client()
            logger.info("✅ WhatsApp Bridge cerrado")
        except Exception as e:
            logger.error(f"Error cerrando WhatsApp Bridge: {e}")

    def _setup_event_handlers(self):
        """
        Configura los manejadores de eventos de WhatsApp Web
        """
        # Aquí se configurarían los eventos de whatsapp-web.js
        # Por ejemplo, en un script de Node.js separado
        pass

    async def _start_whatsapp_client(self):
        """
        Inicia el cliente de WhatsApp (vía puente con Node.js)
        """
        # Esta función se comunicaría con un proceso Node.js
        # que ejecuta whatsapp-web.js
        pass

    async def _stop_whatsapp_client(self):
        """
        Detiene el cliente de WhatsApp
        """
        pass

    async def send_message(self, to_number: str, message: str) -> Dict[str, Any]:
        """
        Envía un mensaje a un número específico
        """
        try:
            if not self.client_connected:
                return {
                    "success": False,
                    "error": "Cliente no conectado"
                }

            # Enviar comando al proceso Node.js
            command = {
                "action": "SEND_MESSAGE",
                "to": to_number,
                "message": message,
                "timestamp": datetime.now().isoformat()
            }

            result = await self._execute_command(command)

            logger.info(f"📤 Mensaje enviado a {to_number}")
            logger.info(f"  Contenido: {message[:100]}")

            return result

        except Exception as e:
            logger.error(f"Error enviando mensaje: {e}")
            return {"success": False, "error": str(e)}

    async def reply_to_message(
        self,
        message_id: str,
        response: str
    ) -> Dict[str, Any]:
        """
        Responde a un mensaje específico
        """
        try:
            if not self.client_connected:
                return {
                    "success": False,
                    "error": "Cliente no conectado"
                }

            command = {
                "action": "REPLY_MESSAGE",
                "message_id": message_id,
                "response": response,
                "timestamp": datetime.now().isoformat()
            }

            result = await self._execute_command(command)

            logger.info(f"💬 Respuesta preparada para mensaje {message_id}")
            logger.info(f"  Respuesta: {response[:100]}")

            return result

        except Exception as e:
            logger.error(f"Error respondiendo mensaje: {e}")
            return {"success": False, "error": str(e)}

    async def get_chat_messages(
        self,
        chat_identifier: str,
        limit: int = 50
    ) -> Dict[str, Any]:
        """
        Obtiene mensajes de un chat específico
        """
        try:
            if not self.client_connected:
                return {
                    "success": False,
                    "error": "Cliente no conectado"
                }

            command = {
                "action": "GET_CHAT_MESSAGES",
                "chat_id": chat_identifier,
                "limit": limit,
                "timestamp": datetime.now().isoformat()
            }

            result = await self._execute_command(command)

            logger.info(f"🔄 Obteniendo mensajes de {chat_identifier}")

            return result

        except Exception as e:
            logger.error(f"Error obteniendo chat: {e}")
            return {"success": False, "error": str(e)}

    async def get_chats_list(self) -> Dict[str, Any]:
        """
        Obtiene lista de chats activos
        """
        try:
            if not self.client_connected:
                return {
                    "success": False,
                    "error": "Cliente no conectado"
                }

            command = {
                "action": "GET_CHATS_LIST",
                "timestamp": datetime.now().isoformat()
            }

            result = await self._execute_command(command)

            logger.info("📋 Obteniendo lista de chats")

            return result

        except Exception as e:
            logger.error(f"Error obteniendo chats: {e}")
            return {"success": False, "error": str(e)}

    async def _execute_command(self, command: Dict[str, Any]) -> Dict[str, Any]:
        """
        Ejecuta un comando en el proceso Node.js
        """
        # Esta función se comunicaría con el proceso Node.js
        # mediante WebSocket, pipes o HTTP
        try:
            # Simular ejecución
            await asyncio.sleep(0.1)

            return {
                "success": True,
                "command": command,
                "result": "Command queued"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }

    def add_event_callback(
        self,
        event_type: str,
        callback: Callable[[Dict[str, Any]], None]
    ):
        """
        Agrega un callback para un tipo de evento
        """
        if event_type in self.callbacks:
            self.callbacks[event_type].append(callback)
        else:
            logger.warning(f"Tipo de evento desconocido: {event_type}")

    async def handle_incoming_message(self, msg_data: Dict[str, Any]):
        """
        Maneja un mensaje entrante
        """
        try:
            logger.info(f"📨 Mensaje recibido de {msg_data.get('from', 'Desconocido')}")

            # Llamar callbacks registrados
            if "message_received" in self.callbacks:
                for callback in self.callbacks["message_received"]:
                    try:
                        await callback(msg_data)
                    except Exception as e:
                        logger.error(f"Error en callback de mensaje: {e}")

        except Exception as e:
            logger.error(f"Error manejando mensaje entrante: {e}")

    async def handle_qr_code(self, qr_data: str):
        """
        Maneja la recepción de código QR
        """
        try:
            logger.info("📱 Código QR recibido para escanear")

            if "qr_code" in self.callbacks:
                for callback in self.callbacks["qr_code"]:
                    try:
                        await callback(qr_data)
                    except Exception as e:
                        logger.error(f"Error en callback de QR: {e}")

        except Exception as e:
            logger.error(f"Error manejando QR: {e}")

    async def handle_client_ready(self):
        """
        Maneja cuando el cliente está listo
        """
        try:
            logger.info("✅ Cliente WhatsApp listo")

            if "client_ready" in self.callbacks:
                for callback in self.callbacks["client_ready"]:
                    try:
                        await callback()
                    except Exception as e:
                        logger.error(f"Error en callback de ready: {e}")

        except Exception as e:
            logger.error(f"Error manejando ready: {e}")

    async def handle_client_disconnected(self, reason: str):
        """
        Maneja cuando el cliente se desconecta
        """
        try:
            logger.warning(f"⚠️ Cliente WhatsApp desconectado: {reason}")
            self.client_connected = False

            if "client_disconnected" in self.callbacks:
                for callback in self.callbacks["client_disconnected"]:
                    try:
                        await callback(reason)
                    except Exception as e:
                        logger.error(f"Error en callback de desconexión: {e}")

        except Exception as e:
            logger.error(f"Error manejando desconexión: {e}")

    def get_status(self) -> Dict[str, Any]:
        """
        Obtiene el estado actual del bridge
        """
        return {
            "connected": self.client_connected,
            "session_path": self.session_path,
            "auto_response": self.auto_response_enabled,
            "registered_callbacks": {
                event: len(callbacks) for event, callbacks in self.callbacks.items()
            }
        }

    def set_auto_response(self, enabled: bool):
        """
        Activa/desactiva auto-respuesta
        """
        self.auto_response_enabled = enabled
        logger.info(f"Auto-respuesta {'activada' if enabled else 'desactivada'}")


class WhatsAppEventHandler:
    """
    Manejador de eventos de WhatsApp
    Convierte eventos de whatsapp-web.js al formato del sistema
    """

    @staticmethod
    def format_message_event(msg: Any) -> Dict[str, Any]:
        """
        Convierte evento de mensaje de whatsapp-web.js a formato interno
        """
        try:
            # Extraer información del contacto
            contact = msg._sender
            contact_info = {
                "name": contact.name or "Desconocido",
                "pushname": getattr(contact, 'pushname', None),
                "number": contact.id.user if contact else "unknown"
            }

            return {
                "id": msg.id._serialized if hasattr(msg.id, '_serialized') else str(msg.id),
                "from": msg.from,
                "to": msg.to,
                "body": msg.body,
                "timestamp": datetime.fromtimestamp(msg.timestamp).isoformat(),
                "contact": contact_info,
                "has_media": msg.hasMedia,
                "type": msg.type
            }
        except Exception as e:
            logger.error(f"Error formateando mensaje: {e}")
            return {}

    @staticmethod
    def is_valid_incoming_message(msg: Any, blocked_numbers: List[str] = None) -> bool:
        """
        Verifica si un mensaje es válido para procesar
        """
        try:
            # Ignorar mensajes propios
            if msg.fromMe:
                return False

            # Ignorar mensajes de grupos
            if hasattr(msg, 'to') and msg.to and hasattr(msg.to, 'groupMetadata'):
                if msg.to.groupMetadata:
                    return False

            # Ignorar números bloqueados
            if blocked_numbers:
                from_number = msg.from
                for blocked in blocked_numbers:
                    if blocked in from_number:
                        return False

            # Ignorar mensajes vacíos
            if not msg.body or not msg.body.strip():
                return False

            return True

        except Exception as e:
            logger.error(f"Error validando mensaje: {e}")
            return False


# Exportaciones
__all__ = [
    "WhatsAppBridge",
    "WhatsAppEventHandler",
]
