from langchain_openai import ChatOpenAI
from langchain.agents import AgentExecutor
from cognita.nodes.tools.medical_tools import fetch_medical_data, calculate_medical_analytics
from typing import TypedDict, List, Dict, Any, Optional
import os

# Placeholder for settings if not available in context
try:
    from cognita.config.settings import OPENAI_API_KEY
except ImportError:
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

class MedicalAnalysisState(TypedDict):
    """Estado para análisis médicos complejos"""
    user_query: str
    raw_data: Optional[Dict[str, Any]]
    analysis_results: Optional[Dict[str, Any]]
    final_response: str
    messages: List[Any] # For agent scratchpad

def create_medical_analysis_agent():
    """Crea agente que AUTOMÁTICAMENTE elige las herramientas en orden"""

    if not OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY is not set")

    llm = ChatOpenAI(
        model="gpt-4o",
        temperature=0,
        api_key=OPENAI_API_KEY
    )

    # Le das AMBAS herramientas
    tools = [fetch_medical_data, calculate_medical_analytics]

    # Usamos create_tool_calling_agent o similar si usamos versiones modernas de LangChain
    # Aquí simplificamos usando una estructura básica de agente
    from langchain.agents import create_tool_calling_agent
    from langchain_core.prompts import ChatPromptTemplate

    prompt = ChatPromptTemplate.from_messages([
        ("system", """Eres un asistente de análisis médico experto y eficiente.

Tu OBJETIVO es responder a la pregunta del usuario basándote EXCLUSIVAMENTE en datos reales.

SIGUE ESTE PROCESO LÓGICO:
1. Analiza la pregunta para entender qué datos necesitas.
2. USA la herramienta `fetch_medical_data` para obtener los registros crudos de la base de datos.
   - Selecciona la tabla correcta (pacientes, appointments, etc.).
   - Aplica filtros precisos.
3. SI la pregunta requiere cálculos (porcentajes, promedios, sumas), USA la herramienta `calculate_medical_analytics`.
   - Pásale los datos que obtuviste en el paso anterior.
4. Finalmente, RESPONDE al usuario interpretando los resultados.

NO inventes datos. NO hagas cálculos mentales complejos si puedes usar la herramienta.
"""),
        ("placeholder", "{chat_history}"),
        ("human", "{input}"),
        ("placeholder", "{agent_scratchpad}"),
    ])

    agent = create_tool_calling_agent(llm, tools, prompt)
    agent_executor = AgentExecutor(agent=agent, tools=tools, verbose=True)

    return agent_executor

def node_medical_analysis(state: MedicalAnalysisState) -> Dict[str, Any]:
    """
    Nodo que ejecuta el agente médico.
    """
    try:
        agent_executor = create_medical_analysis_agent()

        # El agente se encarga de TODO el flujo
        response = agent_executor.invoke({
            "input": state["user_query"],
            "chat_history": [] # Could be passed from state if needed
        })

        final_response = response["output"]

        return {
            "final_response": final_response,
            # "raw_data": ...,
            # "analysis_results": ...
        }

    except Exception as e:
        return {
            "final_response": f"Error during analysis: {str(e)}"
        }
