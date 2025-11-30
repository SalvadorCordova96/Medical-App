"""
Medical Query Node - Búsqueda Híbrida (SQL + Vector)
Responsabilidad: Manejar consultas complejas sobre la agenda médica usando PostgreSQL y PgVector
"""

from typing import Dict, Any, List, Optional
import json
import anthropic
import psycopg2
from psycopg2.extras import RealDictCursor
import openai
from cognita.states.state_padre import CognitaState
from cognita.config.settings import get_settings

class MedicalQueryNode:
    """
    Nodo especializado en consultas médicas híbridas
    Combina filtros SQL estrictos con búsqueda semántica vectorial
    """

    def __init__(self):
        self.settings = get_settings()
        self.anthropic_client = None
        self.openai_client = None
        
        # Inicializar clientes IA
        try:
            if self.settings.ANTHROPIC_API_KEY:
                self.anthropic_client = anthropic.Anthropic(api_key=self.settings.ANTHROPIC_API_KEY)
            if self.settings.OPENAI_API_KEY:
                self.openai_client = openai.OpenAI(api_key=self.settings.OPENAI_API_KEY)
        except Exception as e:
            print(f"⚠️ Error inicializando clientes IA en MedicalNode: {e}")

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Ejecuta el flujo de consulta médica
        1. Analizar intención (LLM) -> Filtros + Query Semántico
        2. Generar Embedding
        3. Ejecutar Query Híbrida en Postgres
        4. Sintetizar respuesta
        """
        query = state.get("query", "")
        print(f"🏥 MEDICAL NODE: Procesando '{query}'")

        try:
            # 1. Análisis de Consulta
            analysis = self._analyze_query(query)
            if not analysis:
                return self._error_result("No pude entender los criterios de búsqueda médica.")

            print(f"📊 Análisis: {json.dumps(analysis, indent=2)}")

            # 2. Ejecución en Base de Datos
            results = self._execute_hybrid_query(analysis)
            
            # 3. Síntesis de Respuesta
            response = self._synthesize_response(query, results, analysis)

            return {
                "agent_results": {
                    "medical_search": {
                        "response": response,
                        "data": results,
                        "analysis": analysis
                    }
                },
                "nodes_executed": ["medical_query"]
            }

        except Exception as e:
            import traceback
            print(f"❌ Error en MedicalNode: {e}")
            print(traceback.format_exc())
            return self._error_result(f"Ocurrió un error técnico al consultar la agenda: {str(e)}")

    def _error_result(self, message: str) -> Dict[str, Any]:
        return {
            "agent_results": {"medical_search": {"response": message}},
            "nodes_executed": ["medical_query_error"]
        }

    def _analyze_query(self, query: str) -> Optional[Dict[str, Any]]:
        """Usa LLM para extraer filtros SQL y query semántico"""
        if not self.anthropic_client:
            return None

        prompt = f"""Eres un experto en SQL y bases de datos médicas.
Tu tarea es convertir una pregunta en lenguaje natural en una estructura JSON para una consulta híbrida.

ESQUEMA DE BASE DE DATOS (PostgreSQL):
Tabla: appointments
Columnas:
- fecha (DATE): YYYY-MM-DD
- hora (TIME): HH:MM
- profesional (VARCHAR): Nombre del podólogo
- paciente (VARCHAR): Nombre del paciente
- monto (DECIMAL): Costo de la cita
- estado (VARCHAR): 'Completada', 'No Asistió', 'Cancelada', 'Programada'
- motivo (TEXT): Razón de la visita (Semántico)
- notas (TEXT): Observaciones (Semántico)

INSTRUCCIONES:
1. Extrae filtros exactos para columnas estructuradas (fecha, monto, profesional, estado).
2. Extrae el concepto semántico para búsqueda vectorial (motivo, notas).
3. Retorna SOLO JSON válido.

Ejemplo: "Pacientes con dolor de uña que pagaron más de 500 en Agosto"
JSON:
{{
  "semantic_query": "dolor de uña onicocriptosis",
  "sql_filters": {{
    "monto_min": 500,
    "fecha_inicio": "2025-08-01",
    "fecha_fin": "2025-08-31"
  }}
}}

Consulta: "{query}"
JSON:"""

        try:
            response = self.anthropic_client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=300,
                messages=[{"role": "user", "content": prompt}]
            )
            # Limpiar respuesta para obtener solo JSON
            content = response.content[0].text.strip()
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0].strip()
            elif "{" not in content:
                return None
            
            return json.loads(content)
        except Exception as e:
            print(f"Error analizando query: {e}")
            return None

    def _get_embedding(self, text: str) -> Optional[List[float]]:
        """Genera embedding para la búsqueda semántica"""
        if not self.openai_client or not text:
            return None
        try:
            response = self.openai_client.embeddings.create(
                input=text,
                model="text-embedding-3-small"
            )
            return response.data[0].embedding
        except Exception as e:
            print(f"Error generando embedding: {e}")
            return None

    def _execute_hybrid_query(self, analysis: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Construye y ejecuta la query SQL + Vector"""
        conn = None
        try:
            conn = psycopg2.connect(
                host=self.settings.POSTGRES_HOST,
                port=self.settings.POSTGRES_PORT,
                user=self.settings.POSTGRES_USER,
                password=self.settings.POSTGRES_PASSWORD,
                dbname=self.settings.POSTGRES_DB
            )
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            # Construir cláusula WHERE dinámica
            where_clauses = []
            params = []
            filters = analysis.get("sql_filters", {})

            if "monto_min" in filters:
                where_clauses.append("monto >= %s")
                params.append(filters["monto_min"])
            
            if "monto_max" in filters:
                where_clauses.append("monto <= %s")
                params.append(filters["monto_max"])

            if "fecha_inicio" in filters:
                where_clauses.append("fecha >= %s")
                params.append(filters["fecha_inicio"])

            if "fecha_fin" in filters:
                where_clauses.append("fecha <= %s")
                params.append(filters["fecha_fin"])

            if "profesional" in filters:
                where_clauses.append("profesional ILIKE %s")
                params.append(f"%{filters['profesional']}%")

            if "estado" in filters:
                where_clauses.append("estado ILIKE %s")
                params.append(filters["estado"])

            # Lógica Híbrida
            semantic_query = analysis.get("semantic_query", "")
            embedding = self._get_embedding(semantic_query) if semantic_query else None

            sql = "SELECT id, fecha, hora, paciente, profesional, motivo, monto, notas"
            
            if embedding:
                # Si hay búsqueda semántica, ordenar por distancia coseno
                # Operador <-> es distancia L2, <=> es coseno (si normalizado)
                # text-embedding-3-small devuelve vectores normalizados, así que <=> es óptimo
                sql += ", 1 - (embedding <=> %s::vector) as similitud"
                params.append(embedding)
                sql += " FROM appointments"
            else:
                sql += " FROM appointments"

            if where_clauses:
                sql += " WHERE " + " AND ".join(where_clauses)

            if embedding:
                sql += " ORDER BY embedding <=> %s::vector LIMIT 10"
                params.append(embedding) # Se repite el parámetro para el ORDER BY
            else:
                sql += " ORDER BY fecha DESC LIMIT 10"

            print(f"🐘 SQL: {sql}")
            # Ajustar params para duplicado de embedding
            # Nota: psycopg2 maneja la interpolación segura
            
            cursor.execute(sql, params)
            results = cursor.fetchall()
            
            # Convertir a dict serializable (fechas, decimals)
            clean_results = []
            for row in results:
                clean_row = dict(row)
                # Convertir tipos no serializables si es necesario (Date, Decimal)
                for k, v in clean_row.items():
                    if hasattr(v, 'isoformat'):
                        clean_row[k] = v.isoformat()
                    elif hasattr(v, 'to_eng_string'): # Decimal
                        clean_row[k] = float(v)
                clean_results.append(clean_row)

            return clean_results

        except Exception as e:
            print(f"Error SQL: {e}")
            return []
        finally:
            if conn: conn.close()

    def _synthesize_response(self, query: str, results: List[Dict], analysis: Dict) -> str:
        """Genera respuesta final en lenguaje natural"""
        if not self.anthropic_client:
            return "Aquí tienes los resultados encontrados."

        if not results:
            return f"No encontré citas que coincidan con los criterios: {json.dumps(analysis.get('sql_filters', {}))} y tema '{analysis.get('semantic_query')}'."

        context = json.dumps(results, indent=2, ensure_ascii=False)
        
        prompt = f"""Eres un asistente médico administrativo.
Responde a la pregunta del usuario basándote en los resultados de la base de datos.

PREGUNTA: "{query}"

RESULTADOS ENCONTRADOS ({len(results)}):
{context}

INSTRUCCIONES:
- Resume los hallazgos principales.
- Menciona nombres de pacientes y fechas relevantes.
- Si preguntaron por montos, suma los totales si aplica.
- Sé profesional y directo.

Respuesta:"""

        try:
            response = self.anthropic_client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=500,
                messages=[{"role": "user", "content": prompt}]
            )
            return response.content[0].text.strip()
        except Exception:
            return "Encontré información relevante pero tuve problemas para resumirla. Por favor revisa los datos crudos."
