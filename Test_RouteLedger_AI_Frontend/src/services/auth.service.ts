const TOKEN_KEY = 'rl_access_token';
const USER_KEY = 'rl_user';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  merchantIds: string[];
  merchants: { id: string; name: string }[];
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

class AuthService {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (res.status === 401) {
      throw new AuthError('Credenciales inválidas');
    }

    if (res.status === 429) {
      throw new AuthError('Demasiados intentos. Intente más tarde.');
    }

    if (!res.ok) {
      throw new AuthError('Error del servidor');
    }

    const data: LoginResponse = await res.json();

    sessionStorage.setItem(TOKEN_KEY, data.accessToken);
    sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));

    return data;
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  getUser(): AuthUser | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  async fetchMe(): Promise<AuthUser> {
    const token = this.getToken();
    if (!token) throw new AuthError('No autenticado');

    const res = await fetch('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      this.logout();
      throw new AuthError('Sesión expirada');
    }

    if (!res.ok) {
      throw new AuthError('Error del servidor');
    }

    const user = await res.json();
    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      merchantIds: user.merchantIds,
      merchants: user.merchants ?? [],
    };
    sessionStorage.setItem(USER_KEY, JSON.stringify(authUser));
    return authUser;
  }

  authHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export const authService = new AuthService();
