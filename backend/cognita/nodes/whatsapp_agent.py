"""
WhatsApp Agent - Gestiona mensajes de WhatsApp con LLM
Recibe mensajes, notifica al usuario, genera respuestas automáticas amigables
y procesa comandos para envío manual y revisión de conversaciones
"""

import json
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
from cognita.states.state_padre import CognitaState
from cognita.utils import LLMClient

logger = logging.getLogger(__name__)


class WhatsAppAgent:
    """
    Agente que gestiona mensajes de WhatsApp con LLM
    - Recibe mensajes via WhatsApp Web
    - Notifica al usuario sobre mensajes entrantes
    - Genera respuestas automáticas amables
    - Procesa comandos del usuario para respuesta manual
    - Permite reversar conversaciones
    """

    def __init__(self):
        self.llm_client = LLMClient()
        self.auto_response_enabled = True
        self.system_prompt = """Eres un asistente de WhatsApp muy amable y profesional.

INSTRUCCIONES:
1. Cuando alguien escriba, responde de forma cálida y profesional
2. Explica que la persona está ocupada pero que le has dado el mensaje
3. Indica que la persona responderá pronto
4. Mantén el tono amigable, profesional y empático
5. NUNCA prometas un tiempo específico de respuesta
6. NUNCA des información personal
7. Máximo 2-3 líneas por respuesta
8. Usa emojis con moderación (😊, 👍)

EJEMPLOS DE RESPUESTAS AUTOMÁTICAS:
- "¡Hola! Gracias por escribir. He notificado a [nombre] sobre tu mensaje. Te responderá pronto 😊"
- "Hola, [nombre] está ocupado en este momento, pero le he pasado tu mensaje. ¡Gracias por tu paciencia!"
- "¡Gracias por contactarnos! He informado a [nombre] sobre tu consulta. Te escribirá pronto."
- "Hola de nuevo! Ya he compartido tu mensaje. [nombre] te contestará cuando pueda."

IMPORTANTE: Adapta la respuesta al contexto del mensaje inicial si es posible."""

        # Comandos disponibles
        self.commands = {
            "RESPONDER": "/responder <id_mensaje> <respuesta>",
            "ENVIAR": "/enviar <número> <mensaje>",
            "REVERSAR": "/reversar <número_o_chat>",
            "AUTO": "/auto on|off",
            "CHATS": "/chats",
            "AYUDA": "/ayuda"
        }

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Procesa mensajes y comandos de WhatsApp
        """
        try:
            # Procesar mensajes entrantes
            whatsapp_messages = state.get("whatsapp_messages", [])
            processed_messages = []

            for msg in whatsapp_messages:
                result = await self._process_message(msg)
                processed_messages.append(result)

            # Procesar comandos del usuario
            user_commands = state.get("whatsapp_user_commands", [])
            processed_commands = []

            for cmd in user_commands:
                result = await self._process_command(cmd)
                processed_commands.append(result)

            # Log de actividad
            if whatsapp_messages:
                logger.info(f"WHATSAPP: Procesados {len(whatsapp_messages)} mensajes")
            if user_commands:
                logger.info(f"WHATSAPP: Procesados {len(user_commands)} comandos")

            return {
                "whatsapp_processed_messages": processed_messages,
                "whatsapp_processed_commands": processed_commands,
                "nodes_executed": ["whatsapp_agent"]
            }

        except Exception as e:
            logger.error(f"Error en WhatsApp Agent: {e}")
            return {
                "whatsapp_processed_messages": [],
                "whatsapp_processed_commands": [],
                "nodes_executed": ["whatsapp_agent"]
            }

    async def _process_message(self, msg_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Procesa un mensaje entrante de WhatsApp
        """
        try:
            # Extraer información del mensaje
            message_id = msg_data.get("id", "")
            from_number = msg_data.get("from", "")
            body = msg_data.get("body", "")
            timestamp = msg_data.get("timestamp", datetime.now().isoformat())
            contact_name = msg_data.get("contact", {}).get("name", "Desconocido")
            contact_pushname = msg_data.get("contact", {}).get("pushname", "")

            # Nombre a mostrar
            display_name = contact_pushname or contact_name or from_number

            logger.info(f"WHATSAPP MENSAJE: {display_name} ({from_number})")
            logger.info(f"  Contenido: {body[:100]}{'...' if len(body) > 100 else ''}")

            # Notificar al usuario
            notification = {
                "type": "message_received",
                "message_id": message_id,
                "from": from_number,
                "contact_name": display_name,
                "body": body,
                "timestamp": timestamp,
                "notification_text": f"📱 Nuevo mensaje de {display_name} ({from_number}): {body[:50]}{'...' if len(body) > 50 else ''}"
            }

            # Generar respuesta automática si está habilitada
            auto_response = None
            if self.auto_response_enabled:
                auto_response = await self._generate_auto_response(
                    body, display_name, from_number
                )

                if auto_response:
                    logger.info(f"  Auto-respuesta generada para {display_name}")

            return {
                "message_id": message_id,
                "from": from_number,
                "contact_name": display_name,
                "body": body,
                "timestamp": timestamp,
                "notification": notification,
                "auto_response": auto_response,
                "status": "processed"
            }

        except Exception as e:
            logger.error(f"Error procesando mensaje: {e}")
            return {
                "message_id": msg_data.get("id", ""),
                "status": "error",
                "error": str(e)
            }

    async def _generate_auto_response(
        self,
        message_body: str,
        contact_name: str,
        from_number: str
    ) -> Optional[Dict[str, Any]]:
        """
        Genera respuesta automática usando LLM
        """
        try:
            if not self.llm_client.is_available():
                return self._fallback_auto_response(contact_name)

            # Generar respuesta con LLM
            response = await self.llm_client.generate(
                system_prompt=self.system_prompt,
                prompt=f"""Genera una respuesta automática para este mensaje recibido:

De: {contact_name} ({from_number})
Mensaje: "{message_body}"

La respuesta debe ser breve (máximo 2-3 líneas) y no debe repetir exactamente el mensaje del usuario.""",
                max_tokens=150,
                temperature=0.7
            )

            # Extraer texto de la respuesta
            if isinstance(response, dict):
                text = response.get('text') or response.get('content') or response.get('response')
            else:
                text = str(response)

            # Limpiar respuesta
            text = text.strip()
            if not text:
                return self._fallback_auto_response(contact_name)

            return {
                "response_text": text,
                "from_number": from_number,
                "generated_at": datetime.now().isoformat(),
                "type": "auto_response"
            }

        except Exception as e:
            logger.error(f"Error generando auto-respuesta: {e}")
            return self._fallback_auto_response(contact_name)

    def _fallback_auto_response(self, contact_name: str) -> Dict[str, Any]:
        """
        Respuesta automática sin LLM
        """
        responses = [
            f"¡Hola! Gracias por escribir. He notificado a mi usuario sobre tu mensaje. Te responderá pronto 😊",
            f"Hola {contact_name}, he compartido tu mensaje. Mi usuario te contestará cuando pueda 👍",
            f"¡Gracias por contactarnos! He informado a mi usuario sobre tu consulta. Te escribirá pronto."
        ]

        return {
            "response_text": responses[0],
            "from_number": "",
            "generated_at": datetime.now().isoformat(),
            "type": "auto_response_fallback"
        }

    async def _process_command(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Procesa un comando del usuario
        """
        try:
            command_type = cmd_data.get("type", "").upper()
            command_text = cmd_data.get("command", "")

            logger.info(f"WHATSAPP COMANDO: {command_type} - {command_text[:100]}")

            if command_type == "RESPONDER":
                return await self._cmd_responder(cmd_data)
            elif command_type == "ENVIAR":
                return await self._cmd_enviar(cmd_data)
            elif command_type == "REVERSAR":
                return await self._cmd_reversar(cmd_data)
            elif command_type == "AUTO":
                return await self._cmd_auto(cmd_data)
            elif command_type == "CHATS":
                return await self._cmd_chats(cmd_data)
            elif command_type == "AYUDA":
                return self._cmd_ayuda()
            else:
                return {
                    "type": "error",
                    "message": f"Comando desconocido: {command_type}"
                }

        except Exception as e:
            logger.error(f"Error procesando comando: {e}")
            return {
                "type": "error",
                "message": f"Error ejecutando comando: {str(e)}"
            }

    async def _cmd_responder(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comando: Responder a un mensaje específico
        /responder <id_mensaje> <respuesta>
        """
        message_id = cmd_data.get("message_id", "")
        response_text = cmd_data.get("response", "")

        if not message_id or not response_text:
            return {
                "type": "error",
                "message": "Formato incorrecto. Uso: /responder <id_mensaje> <respuesta>"
            }

        # Aquí se enviaría el mensaje a través del puente WhatsApp
        logger.info(f"WHATSAPP: Enviando respuesta a mensaje {message_id}")
        logger.info(f"  Respuesta: {response_text}")

        return {
            "type": "responder",
            "message_id": message_id,
            "response_text": response_text,
            "status": "queued",
            "message": f"✅ Respuesta preparada para envío a mensaje {message_id}"
        }

    async def _cmd_enviar(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comando: Enviar mensaje a un número
        /enviar <número> <mensaje>
        """
        number = cmd_data.get("number", "")
        message_text = cmd_data.get("message", "")

        if not number or not message_text:
            return {
                "type": "error",
                "message": "Formato incorrecto. Uso: /enviar <número> <mensaje>"
            }

        # Aquí se enviaría el mensaje a través del puente WhatsApp
        logger.info(f"WHATSAPP: Enviando mensaje a {number}")
        logger.info(f"  Mensaje: {message_text}")

        return {
            "type": "enviar",
            "number": number,
            "message_text": message_text,
            "status": "queued",
            "message": f"📤 Mensaje preparado para envío a {number}"
        }

    async def _cmd_reversar(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comando: Reversar/revisar conversación
        /reversar <número_o_chat>
        """
        identifier = cmd_data.get("identifier", "")

        if not identifier:
            return {
                "type": "error",
                "message": "Formato incorrecto. Uso: /reversar <número_o_chat>"
            }

        # Aquí se obtendría la conversación a través del puente WhatsApp
        logger.info(f"WHATSAPP: Obteniendo conversación para {identifier}")

        return {
            "type": "reversar",
            "identifier": identifier,
            "status": "queued",
            "message": f"🔄 Obteniendo conversación con {identifier}..."
        }

    async def _cmd_auto(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comando: Activar/desactivar auto-respuesta
        /auto on|off
        """
        action = cmd_data.get("action", "").lower()

        if action == "on":
            self.auto_response_enabled = True
            return {
                "type": "auto",
                "status": "enabled",
                "message": "✅ Auto-respuestas activadas"
            }
        elif action == "off":
            self.auto_response_enabled = False
            return {
                "type": "auto",
                "status": "disabled",
                "message": "⏸️ Auto-respuestas desactivadas"
            }
        else:
            return {
                "type": "error",
                "message": "Uso: /auto on|off"
            }

    async def _cmd_chats(self, cmd_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comando: Listar chats activos
        /chats
        """
        logger.info("WHATSAPP: Obteniendo lista de chats")

        return {
            "type": "chats",
            "status": "queued",
            "message": "📋 Obteniendo lista de chats activos..."
        }

    def _cmd_ayuda(self) -> Dict[str, Any]:
        """
        Comando: Mostrar ayuda
        /ayuda
        """
        help_text = """
🤖 **WhatsApp Agent - Comandos disponibles:**

**Mensajes entrantes:**
- Los mensajes se procesan automáticamente
- Se genera respuesta automática amable
- Se notifica al usuario

**Comandos para responder:**
/responder <id_mensaje> <respuesta>  - Responder a un mensaje específico
/enviar <número> <mensaje>           - Enviar mensaje directo
/reversar <número>                    - Ver conversación completa

**Configuración:**
/auto on|off                         - Activar/desactivar auto-respuestas
/chats                              - Listar chats activos
/ayuda                              - Mostrar esta ayuda

**Ejemplos:**
/responder msg_123 "Hola Maria, gracias por escribir"
/enviar +573001234567 "Hola, ¿cómo estás?"
/reversar +573001234567
        """.strip()

        return {
            "type": "ayuda",
            "message": help_text
        }
