// Script para verificar que todas las dependencias estén correctamente configuradas
const fs = require('fs');
const path = require('path');

console.log('🔍 Verificando dependencias del Medical Assistant...\n');

// Verificar package.json
const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
const requiredDeps = [
  '@google/genai',
  'eventemitter3',
  'lodash'
];

console.log('📦 Dependencias requeridas:');
requiredDeps.forEach(dep => {
  const isInstalled = packageJson.dependencies && packageJson.dependencies[dep];
  const status = isInstalled ? '✅' : '❌';
  const version = isInstalled ? `(${packageJson.dependencies[dep]})` : '(NO INSTALADA)';
  console.log(`  ${status} ${dep} ${version}`);
});

console.log('\n🔧 Configuración de archivos:');

// Verificar .env.local
if (fs.existsSync('.env.local')) {
  console.log('  ✅ .env.local existe');
  const envContent = fs.readFileSync('.env.local', 'utf8');
  if (envContent.includes('VITE_GEMINI_API_KEY')) {
    console.log('    ✅ Variable VITE_GEMINI_API_KEY configurada');
  } else {
    console.log('    ❌ Falta VITE_GEMINI_API_KEY');
  }
} else {
  console.log('  ❌ .env.local no existe');
}

// Verificar archivos principales
const coreFiles = [
  'src/services/geminiFunctions.ts',
  'src/services/medicalAssistantLiveManager.ts',
  'src/services/medicalBackendService.ts',
  'src/hooks/useMedicalAssistant.ts'
];

console.log('\n📁 Archivos principales:');
coreFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`  ✅ ${file}`);
  } else {
    console.log(`  ❌ ${file} no existe`);
  }
});

// Verificar imports en archivos principales
console.log('\n🔗 Verificando imports:');
const geminiFunctionsContent = fs.readFileSync('src/services/geminiFunctions.ts', 'utf8');
if (geminiFunctionsContent.includes('@google/genai')) {
  console.log('  ✅ geminiFunctions.ts importa @google/genai correctamente');
} else {
  console.log('  ❌ geminiFunctions.ts no importa @google/genai');
}

const managerContent = fs.readFileSync('src/services/medicalAssistantLiveManager.ts', 'utf8');
if (managerContent.includes('@google/genai')) {
  console.log('  ✅ medicalAssistantLiveManager.ts importa @google/genai correctamente');
} else {
  console.log('  ❌ medicalAssistantLiveManager.ts no importa @google/genai');
}

console.log('\n✨ Verificación completada!');
console.log('\n📝 Para configurar tu API key de Gemini:');
console.log('   1. Ve a https://ai.google.dev/');
console.log('   2. Crea una API key');
console.log('   3. Reemplaza "your_gemini_api_key_here" en .env.local con tu clave real');
console.log('\n🚀 Para iniciar la aplicación:');
console.log('   pnpm dev');