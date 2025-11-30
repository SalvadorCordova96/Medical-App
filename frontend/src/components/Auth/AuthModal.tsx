// Modal de autenticación (Login y Registro)
import React, { useState } from 'react';
import { Modal, ModalFooter } from '../UI/Modal';
import Input from '../UI/Input';
import Button from '../UI/Button';
import { User, Mail, Lock, UserPlus, LogIn } from 'lucide-react';
import { authService } from '../../services/authService';
import { RegisterRequest, LoginRequest } from '../../types/auth';
import { useToast } from '../../hooks/useToast';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess?: (username: string) => void;
}

type AuthMode = 'login' | 'register';

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const { success, error } = useToast();

  // Estados para el formulario de login
  const [loginData, setLoginData] = useState<LoginRequest>({
    username: '',
    password: '',
  });

  // Estados para el formulario de registro
  const [registerData, setRegisterData] = useState<RegisterRequest>({
    username: '',
    email: '',
    password: '',
    full_name: '',
  });

  // Errores de validación
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validar formulario de login
  const validateLogin = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!loginData.username.trim()) {
      newErrors.username = 'El nombre de usuario es requerido';
    }

    if (!loginData.password) {
      newErrors.password = 'La contraseña es requerida';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validar formulario de registro
  const validateRegister = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!registerData.username.trim()) {
      newErrors.username = 'El nombre de usuario es requerido';
    } else if (registerData.username.length < 3) {
      newErrors.username = 'El nombre de usuario debe tener al menos 3 caracteres';
    }

    if (!registerData.email.trim()) {
      newErrors.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!registerData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (registerData.password.length < 8) {
      newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Manejar login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateLogin()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await authService.login(loginData);

      if (response.success && response.token && response.user_id && response.username) {
        // Guardar datos en localStorage
        authService.saveUserData(response.token, response.user_id, response.username);

        // Mostrar mensaje de éxito
        success('Inicio de sesión exitoso', `Bienvenido, ${response.username}`);

        // Callback de éxito
        if (onAuthSuccess) {
          onAuthSuccess(response.username);
        }

        // Cerrar modal
        setTimeout(() => {
          onClose();
          resetForms();
        }, 500);
      }
    } catch (err) {
      error('Error de inicio de sesión', err instanceof Error ? err.message : 'Credenciales inválidas');
    } finally {
      setIsLoading(false);
    }
  };

  // Manejar registro
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateRegister()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await authService.register(registerData);

      if (response.success) {
        // Mostrar mensaje de éxito
        success('Registro exitoso', response.message || 'Usuario registrado exitosamente');

        // Cambiar a modo login después del registro
        setTimeout(() => {
          setMode('login');
          setLoginData({
            username: registerData.username,
            password: '',
          });
          resetForms();
        }, 1000);
      }
    } catch (err) {
      error('Error de registro', err instanceof Error ? err.message : 'Error al registrar usuario');
    } finally {
      setIsLoading(false);
    }
  };

  // Resetear formularios
  const resetForms = () => {
    setLoginData({ username: '', password: '' });
    setRegisterData({ username: '', email: '', password: '', full_name: '' });
    setErrors({});
  };

  // Cambiar entre login y registro
  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setErrors({});
  };

  // Manejar cierre del modal
  const handleClose = () => {
    resetForms();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={mode === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}
      description={
        mode === 'login'
          ? 'Ingresa tus credenciales para acceder'
          : 'Completa el formulario para registrarte'
      }
      size="md"
    >
      <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
        {mode === 'login' ? (
          // Formulario de Login
          <div className="space-y-4">
            <Input
              label="Nombre de usuario"
              type="text"
              placeholder="Ingresa tu usuario"
              value={loginData.username}
              onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
              leftIcon={<User size={18} />}
              error={errors.username}
              disabled={isLoading}
              autoFocus
            />

            <Input
              label="Contraseña"
              type="password"
              placeholder="Ingresa tu contraseña"
              value={loginData.password}
              onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
              leftIcon={<Lock size={18} />}
              error={errors.password}
              disabled={isLoading}
            />
          </div>
        ) : (
          // Formulario de Registro
          <div className="space-y-4">
            <Input
              label="Nombre de usuario *"
              type="text"
              placeholder="Mínimo 3 caracteres"
              value={registerData.username}
              onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
              leftIcon={<User size={18} />}
              error={errors.username}
              disabled={isLoading}
              autoFocus
            />

            <Input
              label="Email *"
              type="email"
              placeholder="tu@email.com"
              value={registerData.email}
              onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
              leftIcon={<Mail size={18} />}
              error={errors.email}
              disabled={isLoading}
            />

            <Input
              label="Contraseña *"
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={registerData.password}
              onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
              leftIcon={<Lock size={18} />}
              error={errors.password}
              disabled={isLoading}
            />

            <Input
              label="Nombre completo (opcional)"
              type="text"
              placeholder="Tu nombre completo"
              value={registerData.full_name}
              onChange={(e) => setRegisterData({ ...registerData, full_name: e.target.value })}
              leftIcon={<UserPlus size={18} />}
              disabled={isLoading}
            />
          </div>
        )}

        <ModalFooter className="flex-col space-y-3">
          {/* Botones de acción */}
          <div className="flex w-full space-x-3">
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1"
            >
              Cancelar
            </Button>

            <Button
              type="submit"
              variant="primary"
              isLoading={isLoading}
              leftIcon={mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
              className="flex-1"
            >
              {mode === 'login' ? 'Iniciar Sesión' : 'Registrarse'}
            </Button>
          </div>

          {/* Alternar entre login y registro */}
          <div className="w-full text-center border-t border-gray-200 dark:border-gray-700 pt-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}
              {' '}
              <button
                type="button"
                onClick={toggleMode}
                disabled={isLoading}
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium disabled:opacity-50"
              >
                {mode === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}
              </button>
            </p>
          </div>
        </ModalFooter>
      </form>
    </Modal>
  );
};

export default AuthModal;
