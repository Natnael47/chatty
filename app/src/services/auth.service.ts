import { apiConfig, endpoints } from '../config/api';

// Type definitions
export interface LoginData {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string;
  roles: string[];
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// Token storage keys
const ACCESS_TOKEN_KEY = 'chatty_access_token';
const REFRESH_TOKEN_KEY = 'chatty_refresh_token';
const USER_KEY = 'chatty_user';

class AuthService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private user: User | null = null;

  constructor() {
    // Restore tokens from localStorage on initialization
    this.accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    this.refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      try {
        this.user = JSON.parse(savedUser);
      } catch {
        this.user = null;
      }
    }
  }

  // Token management
  setTokens(accessToken: string, refreshToken: string): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  setUser(user: User): void {
    this.user = user;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  clearAuth(): void {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getRefreshToken(): string | null {
    return this.refreshToken;
  }

  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  // Get auth headers for API requests
  getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      ...apiConfig.headers,
    };
    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }
    return headers;
  }

  // API calls
  async login(data: LoginData): Promise<AuthResponse> {
    const response = await fetch(`${apiConfig.baseURL}${endpoints.auth.login}`, {
      method: 'POST',
      headers: apiConfig.headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    const result = await response.json();
    const authData: AuthResponse = result.data;

    // Store tokens and user
    this.setTokens(authData.tokens.accessToken, authData.tokens.refreshToken);
    this.setUser(authData.user);

    return authData;
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await fetch(`${apiConfig.baseURL}${endpoints.auth.register}`, {
      method: 'POST',
      headers: apiConfig.headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    const result = await response.json();
    const authData: AuthResponse = result.data;

    // Store tokens and user
    this.setTokens(authData.tokens.accessToken, authData.tokens.refreshToken);
    this.setUser(authData.user);

    return authData;
  }

  async refreshAccessToken(): Promise<AuthTokens> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await fetch(`${apiConfig.baseURL}${endpoints.auth.refresh}`, {
      method: 'POST',
      headers: apiConfig.headers,
      body: JSON.stringify({ refreshToken: this.refreshToken }),
    });

    if (!response.ok) {
      this.clearAuth();
      throw new Error('Session expired. Please login again.');
    }

    const result = await response.json();
    const tokens: AuthTokens = result.data;

    this.setTokens(tokens.accessToken, tokens.refreshToken);
    return tokens;
  }

  async logout(): Promise<void> {
    try {
      if (this.accessToken) {
        await fetch(`${apiConfig.baseURL}${endpoints.auth.logout}`, {
          method: 'POST',
          headers: this.getAuthHeaders(),
        });
      }
    } catch {
      // Ignore logout API errors
    } finally {
      this.clearAuth();
    }
  }
}

// Export singleton instance
export const authService = new AuthService();