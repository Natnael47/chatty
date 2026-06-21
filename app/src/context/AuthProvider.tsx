/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { authService, type RegisterData } from '../services/auth.service';
import { socketService } from '../services/socket.service';
import { AuthContext, type AuthContextType } from './AuthContext';

// Provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Restore auth state from localStorage (sync, called once)
function getInitialUser() {
  const savedUser = authService.getUser();
  if (savedUser && authService.isAuthenticated()) {
    socketService.connect();
    return savedUser;
  }
  return null;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Initialize state from localStorage synchronously (before first render)
  const [user, setUser] = useState(() => getInitialUser());
  const [isLoading, setIsLoading] = useState(!authService.isAuthenticated());

  // Mark loading complete after mount
  useEffect(() => {
    setIsLoading(false);
  }, []);

  // Login function
  const login = useCallback(async (username: string, password: string) => {
    const result = await authService.login({ username, password });
    setUser(result.user);
    socketService.connect();
  }, []);

  // Register function
  const register = useCallback(async (data: RegisterData) => {
    const result = await authService.register(data);
    setUser(result.user);
    socketService.connect();
  }, []);

  // Logout function
  const logout = useCallback(async () => {
    socketService.disconnect();
    await authService.logout();
    setUser(null);
  }, []);

  // Context value
  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}