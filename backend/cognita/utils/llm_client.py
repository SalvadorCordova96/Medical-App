"""
Cliente LLM Universal para Cognita AI
Soporta múltiples proveedores: MiniMax, OpenAI, Anthropic
"""

import aiohttp
from typing import Dict, Any, Optional
from enum import Enum

from cognita.config import settings


class LLMProvider(Enum):
    """Proveedores LLM soportados"""

    MINIMAX = "minimax"
    OPENAI = "openai"
    ANTHROPIC = "anthropic"


class LLMClient:
    """Cliente unificado para múltiples proveedores LLM"""

    def __init__(self):
        self.providers = {
            LLMProvider.MINIMAX: {
                "api_key": settings.MINIMAX_API_KEY,
                "endpoint": "https://api.minimax.chat/v1/text/chatcompletion_v2",
                "model": "abab6.5s-chat",
            },
            LLMProvider.OPENAI: {
                "api_key": settings.OPENAI_API_KEY,
                "endpoint": "https://api.openai.com/v1/chat/completions",
                "model": "gpt-3.5-turbo",
            },
            LLMProvider.ANTHROPIC: {
                "api_key": settings.ANTHROPIC_API_KEY,
                "endpoint": "https://api.anthropic.com/v1/messages",
                "model": "claude-3-haiku-20240307",
            },
        }

        # Determinar proveedor por defecto
        self.default_provider = self._get_default_provider()

    def _get_default_provider(self) -> Optional[LLMProvider]:
        """Determina qué proveedor usar por defecto"""
        # Orden de preferencia
        preference_order = [
            LLMProvider.MINIMAX,
            LLMProvider.OPENAI,
            LLMProvider.ANTHROPIC,
        ]

        for provider in preference_order:
            if self.providers[provider]["api_key"]:
                return provider

        return None

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1000,
        provider: Optional[LLMProvider] = None,
    ) -> Dict[str, Any]:
        """
        Genera respuesta usando LLM

        Args:
            prompt: Prompt del usuario
            system_prompt: Prompt del sistema (opcional)
            temperature: Creatividad (0-1)
            max_tokens: Máximo de tokens
            provider: Proveedor específico (opcional)

        Returns:
            Respuesta del LLM con metadatos
        """
        # Usar proveedor especificado o default
        selected_provider = provider or self.default_provider

        if not selected_provider:
            return {
                "text": self._fallback_response(prompt),
                "provider": "fallback",
                "error": "No API keys configured",
            }

        # Intentar con proveedor seleccionado
        try:
            return await self._call_provider(
                selected_provider, prompt, system_prompt, temperature, max_tokens
            )
        except Exception as e:
            # Intentar fallback a otro proveedor
            print(f"Error con {selected_provider.value}: {e}")

            for fallback_provider in [
                LLMProvider.MINIMAX,
                LLMProvider.OPENAI,
                LLMProvider.ANTHROPIC,
            ]:
                if (
                    fallback_provider != selected_provider
                    and self.providers[fallback_provider]["api_key"]
                ):
                    try:
                        return await self._call_provider(
                            fallback_provider,
                            prompt,
                            system_prompt,
                            temperature,
                            max_tokens,
                        )
                    except Exception as e2:
                        print(f"Error con fallback {fallback_provider.value}: {e2}")
                        continue

            # Si todos fallan, usar respuesta de fallback
            return {
                "text": self._fallback_response(prompt),
                "provider": "fallback",
                "error": str(e),
            }

    async def _call_provider(
        self,
        provider: LLMProvider,
        prompt: str,
        system_prompt: Optional[str],
        temperature: float,
        max_tokens: int,
    ) -> Dict[str, Any]:
        """Llama a un proveedor específico"""

        if provider == LLMProvider.MINIMAX:
            return await self._call_minimax(
                prompt, system_prompt, temperature, max_tokens
            )
        elif provider == LLMProvider.OPENAI:
            return await self._call_openai(
                prompt, system_prompt, temperature, max_tokens
            )
        elif provider == LLMProvider.ANTHROPIC:
            return await self._call_anthropic(
                prompt, system_prompt, temperature, max_tokens
            )
        else:
            raise ValueError(f"Proveedor no soportado: {provider}")

    async def _call_minimax(
        self,
        prompt: str,
        system_prompt: Optional[str],
        temperature: float,
        max_tokens: int,
    ) -> Dict[str, Any]:
        """Llama a API de MiniMax"""
        config = self.providers[LLMProvider.MINIMAX]

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": config["model"],
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        headers = {
            "Authorization": f"Bearer {config['api_key']}",
            "Content-Type": "application/json",
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(
                config["endpoint"],
                json=payload,
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=30),
            ) as response:
                if response.status != 200:
                    raise Exception(f"MiniMax API error: {response.status}")

                data = await response.json()

                return {
                    "text": data["choices"][0]["message"]["content"],
                    "provider": "minimax",
                    "model": config["model"],
                    "usage": data.get("usage", {}),
                }

    async def _call_openai(
        self,
        prompt: str,
        system_prompt: Optional[str],
        temperature: float,
        max_tokens: int,
    ) -> Dict[str, Any]:
        """Llama a API de OpenAI"""
        config = self.providers[LLMProvider.OPENAI]

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": config["model"],
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        headers = {
            "Authorization": f"Bearer {config['api_key']}",
            "Content-Type": "application/json",
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(
                config["endpoint"],
                json=payload,
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=30),
            ) as response:
                if response.status != 200:
                    raise Exception(f"OpenAI API error: {response.status}")

                data = await response.json()

                return {
                    "text": data["choices"][0]["message"]["content"],
                    "provider": "openai",
                    "model": config["model"],
                    "usage": data.get("usage", {}),
                }

    async def _call_anthropic(
        self,
        prompt: str,
        system_prompt: Optional[str],
        temperature: float,
        max_tokens: int,
    ) -> Dict[str, Any]:
        """Llama a API de Anthropic"""
        config = self.providers[LLMProvider.ANTHROPIC]

        payload = {
            "model": config["model"],
            "messages": [{"role": "user", "content": prompt}],
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        if system_prompt:
            payload["system"] = system_prompt

        headers = {
            "x-api-key": config["api_key"],
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(
                config["endpoint"],
                json=payload,
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=30),
            ) as response:
                if response.status != 200:
                    raise Exception(f"Anthropic API error: {response.status}")

                data = await response.json()

                return {
                    "text": data["content"][0]["text"],
                    "provider": "anthropic",
                    "model": config["model"],
                    "usage": data.get("usage", {}),
                }

    def _fallback_response(self, prompt: str) -> str:
        """Respuesta de fallback cuando no hay APIs configuradas"""
        return (
            "No se han configurado API keys para proveedores LLM. "
            "Por favor, configura al menos una API key en el archivo .env:\n"
            "- MINIMAX_API_KEY\n"
            "- OPENAI_API_KEY\n"
            "- ANTHROPIC_API_KEY"
        )

    def is_available(self) -> bool:
        """Verifica si hay al menos un proveedor disponible"""
        return self.default_provider is not None
