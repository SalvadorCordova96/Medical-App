"""
Sistema de Licencias Local de Cognita AI
Gestión de licencias y suscripciones sin servidor
"""

import json
import hashlib
from datetime import datetime, timedelta
from typing import Optional, Dict, Any

from cognita.config import settings


class LicenseManager:
    """Gestor de licencias local"""

    PLANS = {
        "free": {
            "name": "Plan Gratuito",
            "max_queries_per_day": 20,
            "agents_available": ["detective", "socratic"],
            "duration_days": 365,
        },
        "basic": {
            "name": "Plan Básico",
            "max_queries_per_day": 100,
            "agents_available": [
                "detective",
                "socratic",
                "factchecker",
                "bias_detector",
            ],
            "duration_days": 365,
        },
        "premium": {
            "name": "Plan Premium",
            "max_queries_per_day": 1000,
            "agents_available": "all",
            "duration_days": 365,
        },
    }

    def __init__(self):
        self.licenses_file = settings.LICENSES_DIR / "licenses.json"
        self._ensure_licenses_file()

    def _ensure_licenses_file(self):
        """Asegura que existe el archivo de licencias"""
        if not self.licenses_file.exists():
            self.licenses_file.write_text(json.dumps({}))

    def generate_license(
        self, email: str, plan: str = "free", duration_days: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Genera nueva licencia local

        Args:
            email: Email del usuario
            plan: Plan de suscripción (free, basic, premium)
            duration_days: Duración personalizada (opcional)

        Returns:
            Información de licencia generada
        """
        if plan not in self.PLANS:
            raise ValueError(
                f"Plan '{plan}' no válido. Opciones: {list(self.PLANS.keys())}"
            )

        plan_info = self.PLANS[plan]
        duration = duration_days if duration_days is not None else int(plan_info["duration_days"])  # type: ignore

        # Generar clave de licencia
        license_key = self._generate_license_key(email, plan)

        # Datos de la licencia
        license_data = {
            "license_key": license_key,
            "email": email,
            "plan": plan,
            "plan_name": plan_info["name"],
            "status": "active",
            "created_at": datetime.utcnow().isoformat(),
            "expires_at": (datetime.utcnow() + timedelta(days=duration)).isoformat(),
            "max_queries_per_day": plan_info["max_queries_per_day"],
            "agents_available": plan_info["agents_available"],
        }

        # Guardar licencia
        self._save_license(license_key, license_data)

        return license_data

    def _generate_license_key(self, email: str, plan: str) -> str:
        """Genera clave de licencia única"""
        timestamp = datetime.utcnow().isoformat()
        raw_key = f"{email}:{plan}:{timestamp}"
        hash_key = hashlib.sha256(raw_key.encode()).hexdigest()[:32]

        # Formatear como XXXX-XXXX-XXXX-XXXX
        formatted_key = "-".join([hash_key[i : i + 4].upper() for i in range(0, 16, 4)])

        return formatted_key

    def _save_license(self, license_key: str, license_data: Dict[str, Any]):
        """Guarda licencia en archivo local"""
        licenses = self._load_all_licenses()
        licenses[license_key] = license_data

        self.licenses_file.write_text(json.dumps(licenses, indent=2))

    def _load_all_licenses(self) -> Dict[str, Dict[str, Any]]:
        """Carga todas las licencias"""
        return json.loads(self.licenses_file.read_text())

    def activate_license(self, license_key: str) -> Dict[str, Any]:
        """
        Activa licencia (verifica validez)

        Args:
            license_key: Clave de licencia a activar

        Returns:
            Información de licencia activada
        """
        licenses = self._load_all_licenses()

        if license_key not in licenses:
            raise ValueError("Licencia no encontrada")

        license_data = licenses[license_key]

        # Verificar expiración
        expires_at = datetime.fromisoformat(license_data["expires_at"])
        if datetime.utcnow() > expires_at:
            license_data["status"] = "expired"
            self._save_license(license_key, license_data)
            raise ValueError("Licencia expirada")

        license_data["status"] = "active"
        license_data["last_activated"] = datetime.utcnow().isoformat()
        self._save_license(license_key, license_data)

        return license_data

    def verify_license(self, license_key: str) -> bool:
        """Verifica si licencia es válida"""
        try:
            license_data = self.activate_license(license_key)
            return license_data["status"] == "active"
        except Exception:
            return False

    def get_license_info(self, license_key: str) -> Optional[Dict[str, Any]]:
        """Obtiene información de licencia"""
        licenses = self._load_all_licenses()
        return licenses.get(license_key)

    def list_licenses(self) -> Dict[str, Dict[str, Any]]:
        """Lista todas las licencias"""
        return self._load_all_licenses()
