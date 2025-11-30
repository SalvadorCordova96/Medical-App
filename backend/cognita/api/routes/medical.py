from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional

# Importar el constructor del subgrafo médico
try:
    from cognita.graph.medical_subgraph import build_medical_subgraph
    # Compilar el grafo una vez al importar el módulo (singleton)
    medical_graph_compiled = build_medical_subgraph()
except ImportError as e:
    # Fallback para desarrollo si hay errores de dependencia
    print(f"Error importing medical subgraph: {e}")
    medical_graph_compiled = None

router = APIRouter(prefix="/api/v1/medical", tags=["medical-intelligence"])

class AnalysisRequest(BaseModel):
    query: str

class AnalysisResponse(BaseModel):
    pregunta: str
    respuesta: str
    datos_crudos: Optional[Dict[str, Any]] = None
    calculos: Optional[Dict[str, Any]] = None

@router.post("/analysis", response_model=AnalysisResponse)
async def analyze_medical(request: AnalysisRequest):
    """
    Endpoint para análisis médico inteligente usando LangGraph.
    Usuario pregunta: "¿Porcentaje de pacientes con peso > 50kg?"
    """
    if not medical_graph_compiled:
        raise HTTPException(status_code=503, detail="Medical Intelligence System not initialized")

    try:
        # Invocar el grafo
        # El input debe coincidir con MedicalAnalysisState (transformado por el subgrafo si es necesario)
        # En este caso, el subgrafo espera keys directas o una transformación previa.
        # MedicalAnalysisState en medical_analysis_node.py espera: user_query, raw_data, etc.

        initial_state = {
            "user_query": request.query,
            "raw_data": None,
            "analysis_results": None,
            "final_response": "",
            "messages": []
        }

        result = await medical_graph_compiled.ainvoke(initial_state)

        return {
            "pregunta": request.query,
            "respuesta": result.get("final_response", "No response generated"),
            "datos_crudos": result.get("raw_data"),
            "calculos": result.get("analysis_results")
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing analysis: {str(e)}")
