#!/bin/bash

# Script de inicialización para el Medical Assistant con Gemini Live
# Este script ayuda a configurar todo lo necesario

echo "🏥 Asistente Médico CognitaAI con Gemini Live - Configuración Inicial"
echo "======================================================================"

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    echo "❌ Error: No se encuentra package.json. Ejecuta este script desde el directorio frontend/"
    exit 1
fi

echo ""
echo "📦 Verificando dependencias..."

# Verificar dependencias
if pnpm list @google/genai eventemitter3 lodash > /dev/null 2>&1; then
    echo "✅ Todas las dependencias están instaladas"
else
    echo "⚠️  Algunas dependencias faltan. Instalando..."
    pnpm add @google/genai eventemitter3 lodash
fi

echo ""
echo "🔧 Configurando variables de entorno..."

# Verificar .env.local
if [ -f ".env.local" ]; then
    echo "✅ Archivo .env.local ya existe"
    
    # Verificar si ya tiene API key configurada
    if grep -q "VITE_GEMINI_API_KEY=your_gemini_api_key_here" .env.local; then
        echo "⚠️  API key aún no configurada"
        echo "📝 Pasos para configurar:"
        echo "   1. Ve a https://ai.google.dev/"
        echo "   2. Crea una cuenta o inicia sesión"
        echo "   3. Crea una nueva API key"
        echo "   4. Edita .env.local y reemplaza 'your_gemini_api_key_here' con tu clave"
    else
        echo "✅ API key configurada correctamente"
    fi
else
    echo "⚠️  Creando archivo .env.local..."
    cat > .env.local << EOF
# Configuración para Gemini Medical Assistant
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Medical Assistant Configuration
VITE_MEDICAL_ASSISTANT_ENABLED=true
VITE_MEDICAL_ASSISTANT_AUTO_FILL=true
VITE_MEDICAL_ASSISTANT_AUTO_FILL_THRESHOLD=30

# Audio Configuration
VITE_MEDICAL_AUDIO_SAMPLE_RATE_INPUT=16000
VITE_MEDICAL_AUDIO_SAMPLE_RATE_OUTPUT=24000

# Backend Configuration
VITE_BACKEND_BASE_URL=http://localhost:8000
VITE_BACKEND_MEDICAL_ENDPOINT=http://localhost:8000/api/medical

# Development Configuration
VITE_MEDICAL_ASSISTANT_DEBUG_MODE=true
VITE_MEDICAL_ASSISTANT_LOG_LEVEL=info
EOF
    echo "✅ Archivo .env.local creado"
    echo "⚠️  IMPORTANTE: Configura tu API key de Gemini en .env.local"
fi

echo ""
echo "🧪 Verificando integridad de archivos..."

# Lista de archivos críticos
FILES=(
    "src/services/geminiFunctions.ts"
    "src/services/medicalAssistantLiveManager.ts"
    "src/services/medicalBackendService.ts"
    "src/hooks/useMedicalAssistant.ts"
    "src/components/Medical/MedicalAssistant.tsx"
    "src/components/Medical/MedicalAssistantControls.tsx"
    "src/components/Medical/MedicalTranscriptionDisplay.tsx"
    "src/components/Layout/MainLayoutWithAssistant.tsx"
)

all_files_ok=true
for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✅ $file"
    else
        echo "  ❌ $file (FALTA)"
        all_files_ok=false
    fi
done

if [ "$all_files_ok" = true ]; then
    echo "✅ Todos los archivos están en su lugar"
else
    echo "⚠️  Algunos archivos faltan. Puede que necesites regenerar el proyecto."
fi

echo ""
echo "🚀 Para iniciar la aplicación:"
echo "   pnpm dev"
echo ""
echo "🔧 Para configurar backend (opcional):"
echo "   python backend/medical_endpoints_example.py"
echo ""
echo "📚 Documentación completa en:"
echo "   - README_MEDICAL_ASSISTANT.md"
echo "   - IMPLEMENTACION_ASISTENTE_MEDICO_COMPLETA.md"
echo ""

# Verificar si .env.local tiene la API key configurada
if grep -q "VITE_GEMINI_API_KEY=your_gemini_api_key_here" .env.local 2>/dev/null; then
    echo "⚠️  ⚠️  ⚠️  IMPORTANTE: CONFIGURA TU API KEY DE GEMINI ANTES DE EJECUTAR"
    echo "   Edita .env.local y reemplaza 'your_gemini_api_key_here' con tu API key real"
    echo ""
fi

echo "✨ ¡Configuración completada! 🎉"