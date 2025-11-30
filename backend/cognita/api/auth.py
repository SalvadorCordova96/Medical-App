"""
Gestión de autenticación y registro de usuarios.
"""
from typing import Optional
from datetime import datetime, timedelta
import uuid
import hashlib
import secrets
from .schemas import UserRegister, UserLogin, UserInDB


class AuthManager:
    """
    Gestor de autenticación de usuarios.
    Maneja registro, login y validación de tokens.
    """
    
    def __init__(self, store):
        """
        Inicializa el gestor de autenticación.
        
        Args:
            store: BaseStore para almacenar usuarios
        """
        self.store = store
        self.users_namespace = ("system", "users")
        self.tokens_namespace = ("system", "tokens")
    
    def _hash_password(self, password: str) -> str:
        """Hashea una contraseña usando SHA-256"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def _generate_token(self) -> str:
        """Genera un token seguro aleatorio"""
        return secrets.token_urlsafe(32)
    
    def register_user(self, user_data: UserRegister) -> dict:
        """
        Registra un nuevo usuario.
        
        Args:
            user_data: Datos del usuario a registrar
            
        Returns:
            Dict con user_id y mensaje de éxito
            
        Raises:
            ValueError: Si el usuario ya existe
        """
        # Verificar si el usuario ya existe
        existing = self.store.search(
            self.users_namespace,
            query=user_data.username,
            limit=1
        )
        
        if existing:
            raise ValueError("El usuario ya existe")
        
        # Crear usuario
        user_id = str(uuid.uuid4())
        user_in_db = UserInDB(
            user_id=user_id,
            username=user_data.username,
            email=user_data.email,
            hashed_password=self._hash_password(user_data.password),
            full_name=user_data.full_name,
            created_at=datetime.now(),
            is_active=True
        )
        
        # Guardar en store
        self.store.put(
            self.users_namespace,
            user_id,
            user_in_db.model_dump()
        )
        
        return {
            "user_id": user_id,
            "message": "Usuario registrado exitosamente"
        }
    
    def login_user(self, credentials: UserLogin) -> dict:
        """
        Autentica un usuario y genera un token.
        
        Args:
            credentials: Credenciales de login
            
        Returns:
            Dict con token y user_id
            
        Raises:
            ValueError: Si las credenciales son inválidas
        """
        # Buscar usuario
        results = self.store.search(
            self.users_namespace,
            query=credentials.username,
            limit=1
        )
        
        if not results:
            raise ValueError("Usuario o contraseña incorrectos")
        
        user_data = results[0].value
        hashed_input = self._hash_password(credentials.password)
        
        # Verificar contraseña
        if user_data["hashed_password"] != hashed_input:
            raise ValueError("Usuario o contraseña incorrectos")
        
        if not user_data.get("is_active", True):
            raise ValueError("Usuario inactivo")
        
        # Generar token
        token = self._generate_token()
        token_data = {
            "user_id": user_data["user_id"],
            "username": user_data["username"],
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(days=7)).isoformat()
        }
        
        # Guardar token
        self.store.put(self.tokens_namespace, token, token_data)
        
        return {
            "token": token,
            "user_id": user_data["user_id"],
            "username": user_data["username"]
        }
    
    def validate_token(self, token: str) -> Optional[dict]:
        """
        Valida un token y retorna los datos del usuario.
        
        Args:
            token: Token a validar
            
        Returns:
            Datos del usuario si el token es válido, None si no
        """
        item = self.store.get(self.tokens_namespace, token)
        
        if not item:
            return None
        
        token_data = item.value
        expires_at = datetime.fromisoformat(token_data["expires_at"])
        
        # Verificar expiración
        if datetime.now() > expires_at:
            self.store.delete(self.tokens_namespace, token)
            return None
        
        return token_data
    
    def logout_user(self, token: str) -> bool:
        """
        Cierra sesión eliminando el token.
        
        Args:
            token: Token a invalidar
            
        Returns:
            True si se eliminó correctamente
        """
        self.store.delete(self.tokens_namespace, token)
        return True