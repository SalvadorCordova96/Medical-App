// Tipos para autenticación

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  full_name?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user_id?: string;
  username?: string;
  message?: string;
}

export interface User {
  user_id: string;
  username: string;
  token: string;
}
