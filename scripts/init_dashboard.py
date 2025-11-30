#!/usr/bin/env python3
"""
Script de Inicialización del Dashboard Revolucionario
Sistema cardiovascular médico orgánico - Inicialización completa
"""

import asyncio
import subprocess
import sys
import os
import logging
from pathlib import Path

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class DashboardInitializer:
    """Inicializador del Dashboard Revolucionario"""
    
    def __init__(self):
        self.backend_path = Path("/workspace/backend")
        self.frontend_path = Path("/workspace/frontend")
        
    def check_dependencies(self) -> bool:
        """Verifica que todas las dependencias estén instaladas"""
        logger.info("🔍 Verificando dependencias...")
        
        # Verificar Python
        if sys.version_info < (3, 8):
            logger.error("❌ Se requiere Python 3.8 o superior")
            return False
            
        # Verificar directorio backend
        if not self.backend_path.exists():
            logger.error("❌ Directorio backend no encontrado")
            return False
            
        # Verificar archivos críticos
        critical_files = [
            self.backend_path / "app.py",
            self.backend_path / "api" / "dashboard_routes.py",
            self.backend_path / "cognita" / "nodes" / "dashboard_intelligence_node.py"
        ]
        
        for file_path in critical_files:
            if not file_path.exists():
                logger.error(f"❌ Archivo crítico no encontrado: {file_path}")
                return False
                
        logger.info("✅ Todas las dependencias verificadas")
        return True
        
    def install_dependencies(self) -> bool:
        """Instala las dependencias de Python"""
        logger.info("📦 Instalando dependencias del backend...")
        
        try:
            # Instalar dependencias
            result = subprocess.run([
                sys.executable, "-m", "pip", "install", "-r", 
                str(self.backend_path / "requirements.txt")
            ], capture_output=True, text=True, cwd=self.backend_path)
            
            if result.returncode == 0:
                logger.info("✅ Dependencias instaladas correctamente")
                return True
            else:
                logger.error(f"❌ Error instalando dependencias: {result.stderr}")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error durante instalación: {e}")
            return False
            
    async def test_backend_endpoints(self) -> bool:
        """Prueba los endpoints del backend"""
        logger.info("🧪 Probando endpoints del backend...")
        
        try:
            # Importar después de instalar dependencias
            from app import test_all_endpoints
            
            await test_all_endpoints()
            logger.info("✅ Todos los endpoints del backend funcionando")
            return True
            
        except Exception as e:
            logger.error(f"❌ Error probando endpoints: {e}")
            return False
            
    def check_frontend_files(self) -> bool:
        """Verifica que los archivos del frontend estén presentes"""
        logger.info("🔍 Verificando archivos del frontend...")
        
        frontend_critical_files = [
            self.frontend_path / "src" / "services" / "dashboardService.ts",
            self.frontend_path / "src" / "components" / "Dashboard" / "DashboardRevolutionary.tsx",
            self.frontend_path / "src" / "components" / "Dashboard" / "DashboardIntegration.tsx"
        ]
        
        for file_path in frontend_critical_files:
            if not file_path.exists():
                logger.error(f"❌ Archivo del frontend no encontrado: {file_path}")
                return False
                
        logger.info("✅ Archivos del frontend verificados")
        return True
        
    async def start_backend_server(self) -> bool:
        """Inicia el servidor del backend"""
        logger.info("🚀 Iniciando servidor del backend...")
        
        try:
            # Iniciar servidor en background
            process = subprocess.Popen([
                sys.executable, "-m", "uvicorn", 
                "app:app", 
                "--host", "0.0.0.0",
                "--port", "8000",
                "--log-level", "info"
            ], cwd=self.backend_path)
            
            # Esperar a que el servidor inicie
            await asyncio.sleep(3)
            
            # Verificar que el servidor esté corriendo
            if process.poll() is None:
                logger.info("✅ Servidor del backend iniciado en http://localhost:8000")
                return True
            else:
                logger.error("❌ Error iniciando servidor del backend")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error iniciando servidor: {e}")
            return False
            
    def print_usage_instructions(self):
        """Imprime instrucciones de uso"""
        print("\n" + "="*60)
        print("🏥 DASHBOARD REVOLUCIONARIO - INSTRUCCIONES DE USO")
        print("="*60)
        print("\n🎯 URLs Principales:")
        print("   • API Backend:     http://localhost:8000")
        print("   • Documentación:   http://localhost:8000/api/docs")
        print("   • WebSocket:       ws://localhost:8000/ws/dashboard/live")
        print("   • Health Check:    http://localhost:8000/api/dashboard/health")
        
        print("\n📡 Endpoints del Dashboard:")
        print("   • /api/dashboard/organic-metrics")
        print("   • /api/dashboard/analytical-brain")
        print("   • /api/dashboard/patient-nodes")
        print("   • /api/dashboard/nervous-system")
        print("   • /api/dashboard/energy-flow")
        print("   • /api/dashboard/predictive-insights")
        print("   • /api/dashboard/narrative")
        print("   • /api/dashboard/all")
        
        print("\n🔗 Frontend Integration:")
        print("   • Dashboard Service: /workspace/frontend/src/services/dashboardService.ts")
        print("   • Componente Principal: /workspace/frontend/src/components/Dashboard/")
        print("   • Integración: /workspace/frontend/src/components/Dashboard/DashboardIntegration.tsx")
        
        print("\n🚀 Próximos Pasos:")
        print("   1. Instalar dependencias frontend (npm install)")
        print("   2. Configurar proxy del frontend al backend")
        print("   3. Iniciar frontend (npm start)")
        print("   4. Abrir navegador en: http://localhost:3000")
        
        print("\n🫀 Características del Dashboard:")
        print("   • Sistema cardiovascular que 'respira'")
        print("   • Cerebro analítico con IA")
        print("   • Nodos de pacientes pulsantes")
        print("   • Sistema nervioso de alertas")
        print("   • Flujo de energía orgánica")
        print("   • Predicciones inteligentes")
        print("   • Narrativa del día médico")
        
        print("="*60)
        
    async def run_initialization(self) -> bool:
        """Ejecuta la inicialización completa del sistema"""
        print("\n🫀 INICIANDO DASHBOARD REVOLUCIONARIO")
        print("="*50)
        
        # 1. Verificar dependencias
        if not self.check_dependencies():
            return False
            
        # 2. Instalar dependencias
        if not self.install_dependencies():
            return False
            
        # 3. Verificar frontend
        if not self.check_frontend_files():
            logger.warning("⚠️  Algunos archivos del frontend podrían estar faltando")
            
        # 4. Probar endpoints
        if not await self.test_backend_endpoints():
            logger.warning("⚠️  Algunos endpoints podrían tener problemas")
            
        # 5. Iniciar servidor
        if not await self.start_backend_server():
            return False
            
        # 6. Mostrar instrucciones
        self.print_usage_instructions()
        
        print("\n🎉 ¡DASHBOARD REVOLUCIONARIO INICIADO EXITOSAMENTE!")
        print("   El sistema cardiovascular orgánico está listo para 'respirar'")
        print("   y evolucionar en tiempo real. 🫀💚\n")
        
        return True

async def main():
    """Función principal"""
    initializer = DashboardInitializer()
    
    try:
        success = await initializer.run_initialization()
        if success:
            # Mantener el servidor corriendo
            print("🔄 Servidor corriendo... Presiona Ctrl+C para detener")
            while True:
                await asyncio.sleep(1)
        else:
            print("\n❌ Error en la inicialización del sistema")
            return 1
            
    except KeyboardInterrupt:
        print("\n🛑 Deteniendo Dashboard Revolucionario...")
        return 0
    except Exception as e:
        print(f"\n💥 Error inesperado: {e}")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)