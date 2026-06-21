import { createContext } from 'react';
import type { User, RegisterData } from '../services/auth.service';

// Context type definition
export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

// Create context with undefined default - exported separately for Fast Refresh
export const AuthContext = createContext<AuthContextType | undefined>(undefined);