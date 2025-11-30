from langgraph.graph import StateGraph, START, END
from cognita.nodes.medical_analysis_node import node_medical_analysis, MedicalAnalysisState
from typing import Dict, Any

def transform_input(state: Dict[str, Any]) -> Dict[str, Any]:
    """Transforma estado global a estado médico"""
    return {
        "user_query": state.get("query", ""),
        "raw_data": None,
        "analysis_results": None,
        "final_response": "",
        "messages": []
    }

def transform_output(medical_state: Dict[str, Any]) -> Dict[str, Any]:
    """Transforma estado médico a estado global"""
    return {
        "agent_results": {
            "medical_analytics": {
                "response": medical_state.get("final_response"),
                "data": medical_state.get("analysis_results")
            }
        }
    }

def build_medical_subgraph():
    """Construye el subgrafo médico"""
    workflow = StateGraph(MedicalAnalysisState)
    workflow.add_node("medical_analysis", node_medical_analysis)
    workflow.add_edge(START, "medical_analysis")
    workflow.add_edge("medical_analysis", END)
    return workflow.compile()
