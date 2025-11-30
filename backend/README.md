# Cognita RAG - Backend

Agentic RAG System para Medical & Business Intelligence, construido con **LangGraph**, **LangChain**, y **FastAPI**.

## 🚀 Inicio Rápido

### Requisitos

- Python 3.12+
- PostgreSQL 14+
- Redis 6+

### Setup Local

1. **Clonar repositorio**

```bash
cd backend
```

2. **Crear entorno virtual**

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Instalar dependencias (en orden)**

```bash
pip install -r requirements-base.txt
pip install -r requirements-torch-cpu.txt
pip install -r requirements-ai.txt
```

4. **Configurar variables de entorno**

```bash
cp .env.example .env
# Edita .env con tus valores
```

5. **Ejecutar servidor**

```bash
uvicorn cognita.api.main:app --reload --port 8000
```

📖 Documentación: <http://localhost:8000/docs>

## 📁 Estructura del Proyecto

```
cognita/
├── api/              # FastAPI routes & endpoints
├── graph/            # LangGraph compilados (agents)
├── nodes/            # Nodos del grafo (reutilizables)
├── states/           # Definiciones de estado
├── memory/           # Backends de memoria (Chroma, Redis, etc.)
├── utils/            # Utilidades generales
└── config/           # Configuración centralizada
```

## ⚙️ Configuración

Todas las variables se cargan desde `.env`. Ver `.env.example` para referencia.

**Variables críticas:**

- `OPENAI_API_KEY`: API Key de OpenAI
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `LANGSMITH_API_KEY`: Para tracing (opcional pero recomendado)

## 🧪 Testing

```bash
pytest tests/
pytest tests/ -v --cov=cognita
```

## 📊 Observabilidad

### LangSmith Tracing

```python
from cognita.config import settings
os.environ["LANGSMITH_API_KEY"] = settings.LANGSMITH_API_KEY
```

Accede a: <https://smith.langchain.com>

### Logs

```bash
tail -f logs/app.log
```

## 📝 API Endpoints

Ver documentación interactiva: <http://localhost:8000/docs>

Principales:

- `POST /chat/message` - Chat médico RAG
- `GET /health` - Health check
- `POST /documents/upload` - Cargar documentos
- `GET /medical/analytics` - Analítica médica
