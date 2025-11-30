#!/usr/bin/env python3
"""
Script para ejecutar los tests del Dashboard Revolucionario
Verifica todos los endpoints sin dependencias del entorno
"""

import subprocess
import sys
import os
from pathlib import Path

def run_command(command, description):
    """Ejecuta un comando y maneja errores"""
    print(f"\n{'='*60}")
    print(f"🔧 {description}")
    print(f"{'='*60}")
    
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True, cwd='/workspace')
        
        if result.stdout:
            print("✅ OUTPUT:")
            print(result.stdout)
            
        if result.stderr:
            print("⚠️ ERRORS/WARNINGS:")
            print(result.stderr)
            
        if result.returncode == 0:
            print("✅ SUCCESS")
        else:
            print(f"❌ FAILED (Exit code: {result.returncode})")
            
        return result.returncode == 0
        
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def main():
    """Función principal para ejecutar todos los tests"""
    print("🚀 INICIANDO TESTS DEL DASHBOARD REVOLUCIONARIO")
    print("=" * 60)
    
    # Verificar que estamos en el directorio correcto
    workspace_dir = Path("/workspace")
    if not workspace_dir.exists():
        print("❌ Error: No se encontró el directorio workspace")
        return False
    
    tests_dir = workspace_dir / "tests"
    if not tests_dir.exists():
        print("❌ Error: No se encontró el directorio tests")
        return False
    
    # Cambiar al directorio del workspace
    os.chdir(workspace_dir)
    
    # Paso 1: Verificar dependencias
    print("\n📦 VERIFICANDO DEPENDENCIAS...")
    
    # Instalar pytest si no está disponible
    run_command("pip install pytest pytest-asyncio httpx", "Instalando pytest y dependencias")
    
    # Paso 2: Verificar estructura de archivos
    print("\n📁 VERIFICANDO ESTRUCTURA DE ARCHIVOS...")
    
    required_files = [
        "backend/app.py",
        "backend/api/dashboard_routes.py", 
        "backend/cognita/nodes/dashboard_intelligence_node.py",
        "tests/test_dashboard_endpoints.py"
    ]
    
    for file_path in required_files:
        file = Path(file_path)
        if file.exists():
            print(f"✅ {file_path}")
        else:
            print(f"❌ {file_path} - NO ENCONTRADO")
            return False
    
    # Paso 3: Ejecutar tests específicos por categoría
    print("\n🧪 EJECUTANDO TESTS...")
    
    test_categories = [
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_health_check", "Health Check Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_organic_metrics_endpoint", "Organic Metrics Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_analytical_brain_endpoint", "Analytical Brain Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_patient_nodes_endpoint", "Patient Nodes Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_nervous_system_endpoint", "Nervous System Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_energy_flow_endpoint", "Energy Flow Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_predictive_insights_endpoint", "Predictive Insights Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_narrative_endpoint", "Narrative Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestDashboardEndpoints::test_combined_organic_data_endpoint", "Combined Data Endpoint"),
        ("tests/test_dashboard_endpoints.py::TestWebSocketEndpoint::test_websocket_connection", "WebSocket Connection"),
        ("tests/test_dashboard_endpoints.py::TestDashboardIntegration::test_all_endpoints_respond", "Integration Test")
    ]
    
    passed_tests = 0
    failed_tests = 0
    
    for test_path, description in test_categories:
        success = run_command(f"python -m pytest {test_path} -v", description)
        if success:
            passed_tests += 1
        else:
            failed_tests += 1
    
    # Paso 4: Ejecutar todos los tests juntos
    print("\n🎯 EJECUTANDO SUITE COMPLETA DE TESTS...")
    all_tests_success = run_command(
        "python -m pytest tests/test_dashboard_endpoints.py -v", 
        "Suite Completa de Tests del Dashboard"
    )
    
    # Paso 5: Resumen final
    print("\n" + "=" * 60)
    print("📊 RESUMEN DE TESTS")
    print("=" * 60)
    print(f"✅ Tests Exitosos: {passed_tests}")
    print(f"❌ Tests Fallidos: {failed_tests}")
    print(f"📈 Total Tests: {passed_tests + failed_tests}")
    
    if failed_tests == 0 and all_tests_success:
        print("\n🎉 ¡TODOS LOS TESTS PASARON! El Dashboard Revolucionario está funcionando perfectamente.")
        print("🫀 Todos los endpoints están operativos y respondiendo correctamente.")
    else:
        print("\n⚠️ Algunos tests fallaron. Revisar los logs arriba para más detalles.")
    
    return failed_tests == 0

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)