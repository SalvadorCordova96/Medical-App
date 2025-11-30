"""
Script de Sembrado (Seeding) para Demo de Conocimiento Médico
Carga protocolos de ejemplo en ChromaDB para que el RAG funcione en la demo.
"""

import asyncio
import sys
import os

# Añadir directorio raíz al path para importar módulos
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from cognita.memory.chroma_manager import ChromaManager

async def seed_medical_data():
    print("🌱 Iniciando sembrado de datos médicos para DEMO...")
    
    manager = ChromaManager()
    await manager.initialize()
    
    collection_name = "medical_knowledge"
    
    # Datos de ejemplo (Protocolos estándar simplificados)
    documents = [
        {
            "id": "proto_hta_001",
            "text": """
            PROTOCOLO DE MANEJO: HIPERTENSIÓN ARTERIAL SISTÉMICA (HAS)
            
            1. DIAGNÓSTICO:
            - Presión arterial >= 140/90 mmHg en 2 o más tomas separadas.
            - MAPA o AMPA para confirmación en casos de duda (hipertensión de bata blanca).
            
            2. CLASIFICACIÓN (JNC 8 / ESC):
            - Normal: <120/80
            - Elevada: 120-129/<80
            - Hipertensión Grado 1: 130-139/80-89
            - Hipertensión Grado 2: >=140/90
            
            3. TRATAMIENTO FARMACOLÓGICO INICIAL:
            - Primera línea: IECA (Enalapril, Lisinopril) o ARA-II (Losartán, Telmisartán).
            - Alternativa/Adición: Calcioantagonistas (Amlodipino) o Diuréticos Tiazídicos (Hidroclorotiazida).
            - Pacientes raza negra: Iniciar con Calcioantagonista o Tiazida.
            
            4. METAS TERAPÉUTICAS:
            - General: <130/80 mmHg.
            - Adultos mayores frágiles: <140/90 mmHg.
            
            5. SEGUIMIENTO:
            - Control mensual hasta meta.
            - Cada 3-6 meses una vez controlado.
            - Perfil lipídico y función renal anual.
            """,
            "metadata": {"source": "Guía Clínica HAS 2024", "topic": "Cardiología", "type": "Protocolo"}
        },
        {
            "id": "proto_dm2_001",
            "text": """
            GUÍA RÁPIDA: DIABETES MELLITUS TIPO 2 (DM2)
            
            1. CRITERIOS DIAGNÓSTICOS (ADA):
            - Glucosa ayuno >= 126 mg/dL.
            - HbA1c >= 6.5%.
            - Glucosa al azar >= 200 mg/dL con síntomas clásicos (polidipsia, poliuria, pérdida peso).
            
            2. MANEJO INICIAL:
            - Cambios estilo de vida (Dieta mediterránea, ejercicio 150min/sem).
            - Metformina 850mg c/12h (si FG > 30).
            
            3. INTENSIFICACIÓN (Si no meta en 3 meses):
            - Riesgo CV alto: Añadir GLP-1 o iSGLT2 (Empagliflozina, Dapagliflozina).
            - Falla cardíaca/Renal: Preferir iSGLT2.
            - Costo como prioridad: Sulfonilureas (Glibenclamida - cuidado hipoglucemia) o Tiazolidinedionas.
            
            4. METAS DE CONTROL:
            - HbA1c < 7.0% (general).
            - HbA1c < 8.0% (ancianos/comorbilidad severa).
            - Glucosa ayuno: 80-130 mg/dL.
            - Postprandial: <180 mg/dL.
            """,
            "metadata": {"source": "Estándares ADA 2024", "topic": "Endocrinología", "type": "Guía"}
        },
        {
            "id": "proto_ira_001",
            "text": """
            PROTOCOLO: INFECCIÓN RESPIRATORIA AGUDA (IRA) EN PEDIATRÍA
            
            1. ETIOLOGÍA:
            - Viral (80-90%): Rinovirus, VSR, Influenza, Adenovirus.
            - Bacteriana: S. pneumoniae, H. influenzae, S. pyogenes.
            
            2. CRITERIOS DE ALARMA:
            - Dificultad respiratoria (tiraje, aleteo nasal).
            - Taquipnea según edad (>60 en <2m, >50 en 2-12m, >40 en 1-5a).
            - Cianosis, estridor, rechazo al alimento.
            
            3. MANEJO SINTOMÁTICO (VIRAL):
            - Hidratación adecuada.
            - Control térmico: Paracetamol 10-15 mg/kg/dosis c/6h.
            - Aseo nasal con solución salina.
            - NO usar antibióticos, antitusivos ni antihistamínicos en <2 años.
            
            4. INDICACIÓN ANTIBIÓTICA (Solo si sospecha bacteriana):
            - Amoxicilina 80-90 mg/kg/día dividido en 2-3 dosis por 7-10 días.
            - Alergia penicilina: Macrólidos (Azitromicina, Claritromicina).
            """,
            "metadata": {"source": "Protocolos Pediatría 2023", "topic": "Pediatría", "type": "Protocolo"}
        }
    ]
    
    print(f"📚 Cargando {len(documents)} documentos de ejemplo...")
    
    for doc in documents:
        success = await manager.add_document(
            collection_name=collection_name,
            document_id=doc["id"],
            text=doc["text"],
            metadata=doc["metadata"]
        )
        if success:
            print(f"  ✅ Cargado: {doc['metadata']['source']}")
        else:
            print(f"  ❌ Error cargando: {doc['id']}")
            
    print("\n✨ ¡Sembrado completado! El RAG está listo para la demo.")
    print("Prueba preguntando: '¿Cuál es el tratamiento inicial para hipertensión?'")

if __name__ == "__main__":
    asyncio.run(seed_medical_data())
