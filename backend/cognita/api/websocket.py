"""
WebSocket para audio en tiempo real
Maneja conexiones bidireccionales para voz con MiniMax Realtime API
"""

from fastapi import WebSocket, WebSocketDisconnect
import asyncio
import json
from typing import Optional, Dict, Any
from datetime import datetime

from cognita.services.minimax_realtime_service import MiniMaxRealtimeService
from cognita.nodes.node_conversacional import node_conversacional
from cognita.memory import HybridMemory
from cognita.config.settings import get_settings


class AudioWebSocketManager:
    """
    Maneja conexiones WebSocket para audio en tiempo real
    Integra MiniMax Realtime API con LangGraph
    """

    def __init__(self):
        """Inicializa el manager con servicios necesarios"""
        self.settings = get_settings()
        self.active_streams: Dict[str, str] = {}  # user_id -> stream_id
        self.user_connections: Dict[str, WebSocket] = {}  # user_id -> websocket
        self.minimax_services: Dict[str, MiniMaxRealtimeService] = {}  # user_id -> service
        print("✓ AudioWebSocketManager inicializado")

    async def handle_connection(
        self, 
        websocket: WebSocket, 
        user_id: str
    ):
        """
        Maneja conexión WebSocket de audio
        
        Flujo:
        1. Recibe audio del usuario
        2. Transcribe con MiniMax STT
        3. Procesa con LangGraph (streaming)
        4. Sintetiza con MiniMax TTS
        5. Envía audio de vuelta
        
        Args:
            websocket: Conexión WebSocket con el cliente
            user_id: ID del usuario
        """
        await websocket.accept()
        self.user_connections[user_id] = websocket
        
        # Crear servicio de MiniMax para este usuario
        minimax_service = MiniMaxRealtimeService()
        self.minimax_services[user_id] = minimax_service
        
        # Conectar a MiniMax
        connected = await minimax_service.connect()
        
        if connected:
            await websocket.send_json({
                "type": "connected",
                "message": "Conexión establecida con MiniMax"
            })
        else:
            await websocket.send_json({
                "type": "error",
                "message": "No se pudo conectar a MiniMax"
            })
            await websocket.close()
            return
        
        try:
            while True:
                # Recibir mensaje del cliente
                data = await websocket.receive()
                
                if "bytes" in data:
                    # Audio recibido del usuario
                    audio_chunk = data["bytes"]
                    await self._process_audio(
                        websocket, 
                        user_id, 
                        audio_chunk,
                        minimax_service
                    )
                
                elif "text" in data:
                    # Comando de control (ej: interrupción)
                    try:
                        command = json.loads(data["text"])
                        
                        if command.get("type") == "interrupt":
                            await self._handle_interrupt(user_id, minimax_service)
                        
                        elif command.get("type") == "end_recording":
                            # El usuario terminó de hablar
                            await self._process_final_audio(
                                websocket,
                                user_id,
                                minimax_service
                            )
                    except json.JSONDecodeError:
                        print(f"Error decodificando comando: {data['text']}")
                    
        except WebSocketDisconnect:
            print(f"Usuario {user_id} desconectado")
            await self._cleanup(user_id)
        except Exception as e:
            print(f"Error en handle_connection: {e}")
            await self._cleanup(user_id)

    async def _process_audio(
        self, 
        websocket: WebSocket, 
        user_id: str, 
        audio_chunk: bytes,
        minimax_service: MiniMaxRealtimeService
    ):
        """
        Procesa chunk de audio del usuario en tiempo real
        
        Args:
            websocket: Conexión WebSocket
            user_id: ID del usuario
            audio_chunk: Chunk de audio recibido
            minimax_service: Servicio de MiniMax
        """
        try:
            # Crear generator para el chunk de audio
            async def audio_generator():
                yield audio_chunk
            
            # Transcribir con MiniMax STT
            transcription = ""
            async for text in minimax_service.transcribe_stream(audio_generator()):
                transcription += text
                
                # Enviar transcripción parcial al cliente en tiempo real
                await websocket.send_json({
                    "type": "transcription_partial",
                    "text": text
                })
            
            # Si hay transcripción completa, procesarla
            if transcription.strip():
                await websocket.send_json({
                    "type": "transcription_complete",
                    "text": transcription
                })
                
        except Exception as e:
            print(f"Error en _process_audio: {e}")
            await websocket.send_json({
                "type": "error",
                "message": f"Error procesando audio: {str(e)}"
            })

    async def _process_final_audio(
        self,
        websocket: WebSocket,
        user_id: str,
        minimax_service: MiniMaxRealtimeService
    ):
        """
        Procesa el audio completo y genera respuesta del agente
        
        Args:
            websocket: Conexión WebSocket
            user_id: ID del usuario
            minimax_service: Servicio de MiniMax
        """
        try:
            # Obtener memoria del usuario
            memory = HybridMemory()
            conversation_history = await memory.get_conversation_history(
                user_id=user_id,
                limit=10
            )
            
            # Obtener transcripción acumulada (asumiendo que se guardó)
            # Por ahora usaremos un placeholder - en producción guardarías la transcripción
            transcription = "Consulta del usuario"  # Placeholder
            
            # Generar ID de stream único
            stream_id = f"{user_id}_{asyncio.get_event_loop().time()}"
            self.active_streams[user_id] = stream_id
            
            # Señal de inicio de respuesta
            await websocket.send_json({
                "type": "response_start",
                "stream_id": stream_id
            })
            
            # Obtener respuesta del nodo conversacional en streaming
            # conv_node es ahora una función, no se instancia
            conv_node = node_conversacional
            
            # Stream de texto del LLM
            async def text_stream():
                full_response = ""
                async for token in conv_node.stream_response(
                    transcription, 
                    conversation_history
                ):
                    # Verificar si fue interrumpido
                    if self.active_streams.get(user_id) != stream_id:
                        print(f"Stream {stream_id} interrumpido")
                        break
                    
                    full_response += token
                    
                    # Enviar token al cliente para visualización
                    await websocket.send_json({
                        "type": "response_token",
                        "token": token
                    })
                    
                    yield token
                
                # Guardar respuesta completa en memoria
                if full_response and self.active_streams.get(user_id) == stream_id:
                    await memory.save_interaction(
                        user_id=user_id,
                        query=transcription,
                        response=full_response,
                        timestamp=datetime.now()
                    )
            
            # Convertir texto a audio con MiniMax TTS y enviar
            audio_sent = False
            async for audio_chunk in minimax_service.synthesize_stream(text_stream()):
                # Verificar interrupción
                if self.active_streams.get(user_id) != stream_id:
                    print(f"Audio stream {stream_id} interrumpido")
                    break
                
                # Enviar audio al cliente
                await websocket.send_bytes(audio_chunk)
                audio_sent = True
            
            # Señal de fin de respuesta
            if self.active_streams.get(user_id) == stream_id:
                await websocket.send_json({
                    "type": "response_end",
                    "stream_id": stream_id
                })
            
        except Exception as e:
            print(f"Error en _process_final_audio: {e}")
            import traceback
            print(traceback.format_exc())
            await websocket.send_json({
                "type": "error",
                "message": f"Error generando respuesta: {str(e)}"
            })

    async def _handle_interrupt(
        self, 
        user_id: str,
        minimax_service: MiniMaxRealtimeService
    ):
        """
        Maneja interrupción del usuario
        
        Args:
            user_id: ID del usuario
            minimax_service: Servicio de MiniMax
        """
        # Cambiar stream_id para cancelar generación actual
        if user_id in self.active_streams:
            old_stream_id = self.active_streams[user_id]
            new_stream_id = f"interrupted_{asyncio.get_event_loop().time()}"
            self.active_streams[user_id] = new_stream_id
            print(f"✓ Stream {old_stream_id} interrumpido por usuario {user_id}")
        
        # Enviar comando de interrupción a MiniMax
        await minimax_service.interrupt()
        
        # Notificar al cliente
        if user_id in self.user_connections:
            await self.user_connections[user_id].send_json({
                "type": "interrupted",
                "message": "Respuesta interrumpida"
            })

    async def _cleanup(self, user_id: str):
        """
        Limpia recursos del usuario
        
        Args:
            user_id: ID del usuario
        """
        # Limpiar stream activo
        if user_id in self.active_streams:
            del self.active_streams[user_id]
        
        # Desconectar servicio de MiniMax
        if user_id in self.minimax_services:
            await self.minimax_services[user_id].disconnect()
            del self.minimax_services[user_id]
        
        # Limpiar conexión
        if user_id in self.user_connections:
            del self.user_connections[user_id]
        
        print(f"✓ Recursos limpiados para usuario {user_id}")


# Instancia global del manager
audio_manager = AudioWebSocketManager()
