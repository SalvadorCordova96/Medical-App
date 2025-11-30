"""
Cognita AI - Interfaz CLI Chatbot SIMPLIFICADA
Usa requests en lugar de aiohttp (más estable en Windows)
Con gestión de sesiones para evitar historial cruzado
"""

import sys
import requests
import json
from datetime import datetime
from typing import Optional

# Configuración
API_BASE_URL = "http://localhost:8000"
REQUEST_TIMEOUT = 30

class CognitaChatbotSimple:
    """Cliente CLI simplificado para Cognita AI"""

    def __init__(self):
        self.session = requests.Session()
        self.session.timeout = REQUEST_TIMEOUT
        self.user_id = "cli_user"
        self.connected = False
        self.thread_id = None  # ← Nuevo: almacenar thread_id de la sesión
        self.first_message = True  # ← Nuevo: flag para primera consulta

    def initialize(self) -> bool:
        """Verifica conexión con el servidor"""
        try:
            response = self.session.get(f"{API_BASE_URL}/health")
            if response.status_code == 200:
                data = response.json()
                self.connected = True
                print("OK: Conexión establecada con el servidor")
                print(f"Assistant: Cognita AI v{data.get('version', '2.0.0')}")
                print(f"Agents loaded: {data.get('nodes_loaded', 0)}")
                return True
            else:
                print("Error: No se pudo conectar al servidor")
                return False
        except Exception as e:
            print(f"Error: {e}")
            return False

    def print_banner(self):
        """Muestra banner inicial"""
        banner = """
    ============================================================
                     COGNITA AI CHATBOT
                     (Versión Simple)
    ============================================================
     > Escribe tu consulta y presiona Enter
     > El asistente analizará con pensamiento crítico
     > Verás las consultas en tiempo real en el servidor

     Comandos especiales:
       /help     - Muestra esta ayuda
       /agents   - Lista agentes especializados
       /stats    - Estadísticas del sistema
       /clear    - Limpia la pantalla
       /new      - Inicia nueva conversación (limpia historial)
       /exit     - Salir del chatbot
    ============================================================
        """
        print(banner)

    def send_message(self, message: str) -> bool:
        """Envía mensaje al servidor"""
        try:
            data = {
                "query": message,
                "user_id": self.user_id,
                "new_session": self.first_message,  # ← Nueva sesión en primer mensaje
                "context": {
                    "source": "cli",
                    "timestamp": datetime.now().isoformat()
                }
            }

            response = self.session.post(
                f"{API_BASE_URL}/chat",
                json=data
            )

            if response.status_code == 200:
                result = response.json()

                if result.get("success", False):
                    # Guardar thread_id de la sesión
                    if self.first_message:
                        self.thread_id = result.get("thread_id")
                        print(f"[Nueva sesión iniciada: {self.thread_id[:8]}...]")
                        self.first_message = False

                    print(f"\nA:")
                    print("-" * 60)
                    print(result.get("response", "Sin respuesta"))
                    print("-" * 60)

                    # Mostrar agentes utilizados
                    agents = result.get("agents_used", [])
                    if agents:
                        print(f"\nAgents consulted: {', '.join(agents)}")

                    print(f"Time: {datetime.now().strftime('%H:%M:%S')}")
                    return True
                else:
                    print("Error: Error en la respuesta del asistente")
                    return False
            else:
                print(f"Error: Servidor respondió con {response.status_code}")
                return False

        except requests.exceptions.Timeout:
            print("Timeout: El servidor está tardando en responder")
            return False
        except Exception as e:
            print(f"Error: {e}")
            return False

    def clear_session(self) -> bool:
        """Limpia la sesión actual en el servidor"""
        try:
            response = self.session.post(
                f"{API_BASE_URL}/api/session/clear",
                params={"user_id": self.user_id}
            )
            
            if response.status_code == 200:
                self.first_message = True
                self.thread_id = None
                print("\n✓ Sesión limpiada. Nueva conversación iniciada.")
                return True
            else:
                print("Error limpiando sesión")
                return False
        except Exception as e:
            print(f"Error: {e}")
            return False

    def handle_command(self, command: str) -> bool:
        """Maneja comandos especiales"""
        cmd = command.lower().strip()

        if cmd == "/help":
            self.print_banner()
        elif cmd == "/clear":
            print("\n" * 50)
            self.print_banner()
        elif cmd == "/new":
            self.clear_session()
        elif cmd == "/exit":
            print("Saliendo...")
            return False
        elif cmd == "/agents":
            self.show_agents()
        elif cmd == "/stats":
            self.show_stats()
        else:
            print(f"Comando no reconocido: {command}")
            print("Usa /help para ver comandos disponibles")

        return True

    def show_agents(self):
        """Muestra agentes disponibles"""
        try:
            response = self.session.get(f"{API_BASE_URL}/api/agents")
            if response.status_code == 200:
                agents = response.json()
                print("\nAGENTES ESPECIALIZADOS:")
                print("=" * 40)

                for agent_id, info in agents.items():
                    name = info.get("name", agent_id)
                    desc = info.get("description", "Sin descripción")
                    status = info.get("status", "unknown")

                    print(f"- {name}")
                    print(f"  {desc}")
                    print(f"  Status: {status}\n")
            else:
                print("Error obteniendo lista de agentes")
        except Exception as e:
            print(f"Error: {e}")

    def show_stats(self):
        """Muestra estadísticas"""
        try:
            response = self.session.get(f"{API_BASE_URL}/api/stats")
            if response.status_code == 200:
                stats = response.json()
                print("\nSISTEMA STATS:")
                print("=" * 30)
                print(f"Version: {stats.get('version', 'N/A')}")
                print(f"Nodes count: {stats.get('nodes_count', 0)}")
                print(f"Memory initialized: {stats.get('memory_initialized', False)}")
                print(f"Features: {', '.join(stats.get('features', []))}")
            else:
                print("Error obteniendo estadísticas")
        except Exception as e:
            print(f"Error: {e}")

    def chat_loop(self):
        """Bucle principal de chat"""
        self.print_banner()

        print(f"\nConectado como: {self.user_id}")
        print(f"Servidor: {API_BASE_URL}")
        print(f"Tip: Usa /new para empezar conversación nueva sin historial\n")

        while True:
            try:
                user_input = input("\nTú: ").strip()

                if not user_input:
                    continue

                if user_input.startswith("/"):
                    if not self.handle_command(user_input):
                        break
                    continue

                self.send_message(user_input)

            except KeyboardInterrupt:
                print("\n\nInterrumpido")
                if input("¿Salir? (s/N): ").lower() in ['s', 'si', 'y', 'yes']:
                    break
            except EOFError:
                print("\n¡Hasta luego!")
                break
            except Exception as e:
                print(f"Error inesperado: {e}")

        print("Cerrando conexión...")

def main():
    """Función principal"""
    chatbot = CognitaChatbotSimple()

    try:
        if not chatbot.initialize():
            return 1

        chatbot.chat_loop()

    except KeyboardInterrupt:
        print("\n¡Hasta luego!")
    except Exception as e:
        print(f"Error: {e}")
        return 1

    return 0

if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except Exception as e:
        print(f"Error iniciando chatbot: {e}")
        sys.exit(1)