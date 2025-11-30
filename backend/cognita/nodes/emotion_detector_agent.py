"""
EmotionDetectorAgent - Optimizado para LangGraph
Detección de manipulación emocional usando análisis LLM
"""

from typing import Dict, Any
import anthropic
import json
from cognita.states.state_padre import CognitaState
from cognita.config.settings import get_settings


class EmotionDetectorAgent:
    """
    EmotionDetectorAgent - Compatible con LangGraph
    Detecta manipulación emocional en textos
    """

    def __init__(self):
        try:
            settings = get_settings()
            self.anthropic_client = anthropic.Anthropic(
                api_key=settings.ANTHROPIC_API_KEY
            ) if settings.ANTHROPIC_API_KEY else None
        except Exception as e:
            print(f"Error inicializando Anthropic: {e}")
            self.anthropic_client = None

        # Catálogo de técnicas de manipulación
        self.manipulation_techniques = {
            "gaslighting": "Hacer dudar de la percepción de la realidad",
            "guilt_induction": "Inducir culpa para influir comportamiento",
            "fear_appeal": "Usar miedo para motivar acción",
            "shame": "Atacar autoestima para controlar",
            "minimization": "Restar importancia a sentimientos",
            "victimization": "Hacerse la víctima",
            "love_bombing": "Atención excesiva para crear dependencia",
            "ultimatum": "Forzar decisiones con amenazas",
            "triangulation": "Usar terceros para manipular",
            "passive_aggression": "Hostilidad indirecta"
        }

    async def __call__(self, state: CognitaState) -> Dict[str, Any]:
        """
        Nodo detector de emociones - compatible con LangGraph
        Retorna actualizaciones de estado directamente
        """
        try:
            query = state.get("query", "")

            analysis = await self._analyze_manipulation(query)

            return {
                "agent_results": {
                    "emotion_detector": {
                        "detected_techniques": analysis.get("detected_techniques", []),
                        "risk_level": analysis.get("risk_level", "low"),
                        "warnings": analysis.get("warnings", []),
                        "healthy_alternatives": analysis.get("healthy_alternatives", [])
                    }
                },
                "nodes_executed": ["emotion_detector"],
                "user_emotion": analysis.get("dominant_emotion", "neutral")
            }

        except Exception as e:
            print(f"Error en detector de emociones: {e}")
            return {
                "agent_results": {
                    "emotion_detector": {"error": str(e)}
                },
                "nodes_executed": ["emotion_detector"],
                "user_emotion": "neutral"
            }

    async def _analyze_manipulation(self, text: str) -> Dict[str, Any]:
        """
        Analiza manipulación emocional usando LLM
        Un solo análisis integral
        """
        if not self.anthropic_client:
            return {"detected_techniques": [], "risk_level": "unknown"}

        try:
            prompt = self._build_analysis_prompt(text)

            response = self.anthropic_client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=900,
                messages=[{"role": "user", "content": prompt}]
            )

            # Parsear respuesta JSON
            analysis_text = response.content[0].text.strip()
            if "```json" in analysis_text:
                analysis_text = analysis_text.split("```json")[1].split("```")[0].strip()

            analysis = json.loads(analysis_text)

            # Calcular nivel de riesgo
            analysis["risk_level"] = self._calculate_risk(analysis.get("detected_techniques", []))

            # Generar advertencias
            analysis["warnings"] = self._generate_warnings(analysis.get("detected_techniques", []))

            return analysis

        except Exception as e:
            print(f"Error analizando manipulación: {e}")
            return {"detected_techniques": [], "risk_level": "unknown", "warnings": []}

    def _build_analysis_prompt(self, text: str) -> str:
        """Construye prompt para análisis de manipulación"""
        techniques_list = "\n".join([
            f"- {name}: {desc}"
            for name, desc in self.manipulation_techniques.items()
        ])

        return f"""Eres un psicólogo especializado en identificar manipulación emocional.

TEXTO A ANALIZAR:
{text}

TÉCNICAS DE MANIPULACIÓN:
{techniques_list}

Responde en formato JSON:
{{
    "detected_techniques": [
        {{
            "technique": "nombre_técnica",
            "evidence": "evidencia del texto",
            "severity": "low/medium/high",
            "confidence": 0-100
        }}
    ],
    "dominant_emotion": "neutral/anxious/guilty/fearful",
    "healthy_alternatives": ["alternativa1", "alternativa2"]
}}

Si no hay manipulación evidente, devuelve lista vacía en "detected_techniques"."""

    def _calculate_risk(self, techniques: list) -> str:
        """Calcula nivel de riesgo basado en técnicas detectadas"""
        if not techniques:
            return "low"

        high_count = sum(1 for t in techniques if t.get("severity") == "high")
        medium_count = sum(1 for t in techniques if t.get("severity") == "medium")

        if high_count >= 2:
            return "critical"
        elif high_count >= 1 or medium_count >= 2:
            return "high"
        elif medium_count >= 1:
            return "medium"
        return "low"

    def _generate_warnings(self, techniques: list) -> list:
        """Genera advertencias sobre técnicas detectadas"""
        if not techniques:
            return ["✅ No se detectó manipulación emocional evidente"]

        warnings = []
        for tech in techniques:
            severity = tech.get("severity", "low")
            name = tech.get("technique", "Desconocida")

            if severity == "high":
                warnings.append(f"🚨 ALTA: {name} detectado")
            elif severity == "medium":
                warnings.append(f"⚠️ MEDIA: {name} detectado")
            else:
                warnings.append(f"ℹ️ BAJA: {name} detectado")

        return warnings
