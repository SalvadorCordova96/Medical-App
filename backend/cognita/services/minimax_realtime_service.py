"""
Servicio de MiniMax Realtime API para STT y TTS en tiempo real
Usa WebSocket para comunicación bidireccional con ultra-baja latencia
"""

import asyncio
import json
import base64
import websockets
from typing import AsyncGenerator, Optional, Dict, Any
from cognita.config.settings import get_settings


class MiniMaxRealtimeService:
    """
    Servicio de comunicación con MiniMax Realtime API
    Maneja STT (Speech-to-Text) y TTS (Text-to-Speech) vía WebSocket
    """

    def __init__(self):
        """Inicializa el servicio con configuración"""
        self.settings = get_settings()
        self.api_key = self.settings.MINIMAX_API_KEY
        self.group_id = self.settings.MINIMAX_GROUP_ID
        self.wss_endpoint = self.settings.MINIMAX_WSS_ENDPOINT
        self.voice = self.settings.MINIMAX_TTS_VOICE
        self.sample_rate = self.settings.AUDIO_SAMPLE_RATE
        self.websocket: Optional[websockets.WebSocketClientProtocol] = None

    async def connect(self) -> bool:
        """
        Establece conexión WebSocket con MiniMax API
        
        Returns:
            True si la conexión fue exitosa
        """
        try:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "X-Group-ID": self.group_id
            }
            
            self.websocket = await websockets.connect(
                self.wss_endpoint,
                extra_headers=headers,
                ping_interval=20,
                ping_timeout=10
            )
            
            # Enviar mensaje de configuración inicial
            config_message = {
                "type": "config",
                "config": {
                    "model": "speech-2.6-hd",
                    "language": "es",
                    "voice": self.voice,
                    "sample_rate": self.sample_rate,
                    "enable_interruption": True
                }
            }
            
            await self.websocket.send(json.dumps(config_message))
            
            # Esperar confirmación
            response = await self.websocket.recv()
            result = json.loads(response)
            
            if result.get("type") == "config_ack":
                print("✓ Conexión MiniMax Realtime establecida")
                return True
            else:
                print(f"✗ Error en configuración: {result}")
                return False
                
        except Exception as e:
            print(f"✗ Error conectando a MiniMax: {e}")
            return False

    async def disconnect(self):
        """Cierra la conexión WebSocket"""
        if self.websocket:
            try:
                await self.websocket.close()
                print("✓ Conexión MiniMax cerrada")
            except Exception as e:
                print(f"Error cerrando conexión: {e}")
            finally:
                self.websocket = None

    async def transcribe_stream(
        self, 
        audio_chunks: AsyncGenerator[bytes, None]
    ) -> AsyncGenerator[str, None]:
        """
        Transcribe audio en streaming usando STT de MiniMax
        
        Args:
            audio_chunks: Generator de chunks de audio
            
        Yields:
            Texto transcrito parcial
        """
        try:
            if not self.websocket:
                await self.connect()
            
            # Tarea para enviar audio
            async def send_audio():
                async for chunk in audio_chunks:
                    if self.websocket:
                        # Codificar audio en base64
                        audio_b64 = base64.b64encode(chunk).decode('utf-8')
                        
                        message = {
                            "type": "audio_input",
                            "audio": audio_b64,
                            "format": "pcm",
                            "sample_rate": self.sample_rate
                        }
                        
                        await self.websocket.send(json.dumps(message))
                
                # Señal de fin de audio
                if self.websocket:
                    await self.websocket.send(json.dumps({"type": "audio_end"}))
            
            # Tarea para recibir transcripciones
            async def receive_transcriptions():
                transcription_buffer = ""
                
                while self.websocket:
                    try:
                        response = await asyncio.wait_for(
                            self.websocket.recv(),
                            timeout=5.0
                        )
                        
                        result = json.loads(response)
                        
                        if result.get("type") == "transcription":
                            text = result.get("text", "")
                            is_final = result.get("is_final", False)
                            
                            if text:
                                transcription_buffer += text
                                yield text
                            
                            if is_final:
                                break
                                
                        elif result.get("type") == "error":
                            print(f"Error STT: {result.get('message')}")
                            break
                            
                    except asyncio.TimeoutError:
                        break
                    except Exception as e:
                        print(f"Error recibiendo transcripción: {e}")
                        break
            
            # Ejecutar ambas tareas concurrentemente
            send_task = asyncio.create_task(send_audio())
            
            async for transcription in receive_transcriptions():
                yield transcription
            
            await send_task
            
        except Exception as e:
            print(f"Error en transcribe_stream: {e}")
            yield ""

    async def synthesize_stream(
        self, 
        text_chunks: AsyncGenerator[str, None]
    ) -> AsyncGenerator[bytes, None]:
        """
        Genera audio desde texto en streaming usando TTS de MiniMax
        
        Args:
            text_chunks: Generator de texto (tokens del LLM)
            
        Yields:
            Chunks de audio
        """
        try:
            if not self.websocket:
                await self.connect()
            
            sentence_buffer = ""
            
            async for chunk in text_chunks:
                sentence_buffer += chunk
                
                # Cuando hay una oración completa o fragmento significativo
                if any(p in sentence_buffer for p in ['.', '!', '?', '\n', ',']) and len(sentence_buffer) > 20:
                    
                    if self.websocket:
                        # Enviar texto para síntesis
                        message = {
                            "type": "text_input",
                            "text": sentence_buffer.strip(),
                            "voice": self.voice,
                            "sample_rate": self.sample_rate
                        }
                        
                        await self.websocket.send(json.dumps(message))
                        
                        # Recibir audio generado
                        while True:
                            try:
                                response = await asyncio.wait_for(
                                    self.websocket.recv(),
                                    timeout=2.0
                                )
                                
                                result = json.loads(response)
                                
                                if result.get("type") == "audio_output":
                                    # Decodificar audio de base64
                                    audio_b64 = result.get("audio", "")
                                    audio_bytes = base64.b64decode(audio_b64)
                                    yield audio_bytes
                                    
                                elif result.get("type") == "audio_complete":
                                    break
                                    
                                elif result.get("type") == "error":
                                    print(f"Error TTS: {result.get('message')}")
                                    break
                                    
                            except asyncio.TimeoutError:
                                break
                            except Exception as e:
                                print(f"Error recibiendo audio: {e}")
                                break
                    
                    sentence_buffer = ""
            
            # Procesar texto restante
            if sentence_buffer.strip() and self.websocket:
                message = {
                    "type": "text_input",
                    "text": sentence_buffer.strip(),
                    "voice": self.voice,
                    "sample_rate": self.sample_rate
                }
                
                await self.websocket.send(json.dumps(message))
                
                while True:
                    try:
                        response = await asyncio.wait_for(
                            self.websocket.recv(),
                            timeout=2.0
                        )
                        
                        result = json.loads(response)
                        
                        if result.get("type") == "audio_output":
                            audio_b64 = result.get("audio", "")
                            audio_bytes = base64.b64decode(audio_b64)
                            yield audio_bytes
                            
                        elif result.get("type") == "audio_complete":
                            break
                            
                    except asyncio.TimeoutError:
                        break
                    except Exception as e:
                        print(f"Error recibiendo audio final: {e}")
                        break
            
            # Señal de fin de síntesis
            if self.websocket:
                await self.websocket.send(json.dumps({"type": "synthesis_end"}))
                
        except Exception as e:
            print(f"Error en synthesize_stream: {e}")

    async def interrupt(self):
        """Interrumpe la generación de audio actual"""
        if self.websocket:
            try:
                message = {"type": "interrupt"}
                await self.websocket.send(json.dumps(message))
                print("✓ Interrupción enviada")
            except Exception as e:
                print(f"Error enviando interrupción: {e}")
