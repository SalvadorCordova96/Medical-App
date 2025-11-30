"""
Configuración central de Cognita AI
"""

from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Configuración del sistema"""

    # Información del proyecto
    PROJECT_NAME: str = "Cognita AI Backend"
    VERSION: str = "2.0.0"
    DESCRIPTION: str = "Sistema local de pensamiento crítico contra desinformación"
    ENVIRONMENT: str = "development"  # development, staging, production

    # ============= Security =============
    SECRET_KEY: str = "change-me-in-production"
    ALLOWED_ORIGINS: list = ["http://localhost:3000", "http://localhost:8000"]

    # ============= Model Configuration =============
    MODEL_NAME: str = "gpt-4o"
    TEMPERATURE: float = 0.7
    MAX_TOKENS: int = 2048

    # API Keys (opcional para funcionalidades avanzadas)
    MINIMAX_API_KEY: Optional[str] = None
    MINIMAX_GROUP_ID: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    ANTHROPIC_API_KEY: Optional[str] = None
    TAVILY_API_KEY: Optional[str] = None

    # ============= LangSmith Configuration =============
    LANGSMITH_TRACING: Optional[str] = None  # "true" o "false"
    LANGSMITH_API_KEY: Optional[str] = None
    LANGSMITH_ENDPOINT: str = "https://api.smith.langchain.com"
    LANGSMITH_PROJECT: str = "cognita-ai-dev"
    LANGSMITH_WORKSPACE_ID: Optional[str] = None

    # Redis Local
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None

    # SQLite Local
    DATABASE_URL: str = "sqlite:///./data/cognita.db"
    DATABASE_ECHO: bool = False

    # PostgreSQL + PgVector
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "cognita_medical"

    # Embeddings Locales
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DEVICE: str = "cpu"

    # ChromaDB Embebido
    CHROMA_PATH: str = "./data/chroma_db"
    CHROMA_COLLECTION_NAME: str = "cognita_memories"

    # Sistema de Licencias
    LICENSE_SECRET_KEY: str = "cambiar-esta-clave-secreta-en-produccion"
    LICENSE_ALGORITHM: str = "HS256"
    LICENSE_EXPIRATION_DAYS: int = 365

    # Configuración del Sistema
    LOG_LEVEL: str = "INFO"
    MAX_CONCURRENT_USERS: int = 100
    CACHE_TTL: int = 3600  # 1 hora

    # Configuración de Agentes
    AGENT_TIMEOUT: int = 30  # segundos
    MAX_RETRIES: int = 3
    DEFAULT_LLM_PROVIDER: str = "anthropic"  # minimax, openai, anthropic

    # Configuración de Audio (MiniMax Realtime API)
    MINIMAX_TTS_VOICE: str = "male-qn-qingse"  # Voz por defecto
    AUDIO_SAMPLE_RATE: int = 16000  # Hz
    AUDIO_CHUNK_SIZE: int = 1024  # bytes
    MINIMAX_WSS_ENDPOINT: str = "wss://api.minimaxi.chat/v1/audio/wss"

    # Performance
    ENABLE_SEMANTIC_CACHE: bool = True
    SEMANTIC_CACHE_THRESHOLD: float = 0.9
    MAX_CONTEXT_LENGTH: int = 4000

    # Paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    LICENSES_DIR: Path = DATA_DIR / "licenses"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # Crear directorios necesarios
        self.DATA_DIR.mkdir(parents=True, exist_ok=True)
        self.LICENSES_DIR.mkdir(parents=True, exist_ok=True)
        Path(self.CHROMA_PATH).mkdir(parents=True, exist_ok=True)
        
        # ============= Configurar LangSmith =============
        if self.LANGSMITH_TRACING and self.LANGSMITH_TRACING.lower() == "true":
            import os
            os.environ["LANGCHAIN_TRACING_V2"] = "true"
            
            if self.LANGSMITH_API_KEY:
                os.environ["LANGCHAIN_API_KEY"] = self.LANGSMITH_API_KEY
            
            if self.LANGSMITH_ENDPOINT:
                os.environ["LANGCHAIN_ENDPOINT"] = self.LANGSMITH_ENDPOINT
            
            if self.LANGSMITH_PROJECT:
                os.environ["LANGCHAIN_PROJECT"] = self.LANGSMITH_PROJECT
            
            print(f"✓ LangSmith tracing habilitado - Proyecto: {self.LANGSMITH_PROJECT}")


# Instancia global de configuración
settings = Settings()


# Función para obtener configuración
def get_settings() -> Settings:
    """Retorna la configuración del sistema"""
    return settings