import { useState, useCallback } from 'react';
import { apiConfig } from '../config/api';
import { authService } from '../services/auth.service';

// Types for the hook
interface UseApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

interface UseApiReturn<T> extends UseApiState<T> {
  get: (endpoint: string) => Promise<T | null>;
  post: (endpoint: string, body?: unknown) => Promise<T | null>;
  patch: (endpoint: string, body?: unknown) => Promise<T | null>;
  del: (endpoint: string) => Promise<T | null>;
  reset: () => void;
}

/**
 * Custom hook for making authenticated API requests.
 * Automatically handles token refresh on 401 errors.
 * 
 * @example
 * const { data, loading, error, get, post } = useApi<User[]>();
 * 
 * // GET request
 * await get('/users');
 * 
 * // POST request
 * await post('/chat/rooms', { name: 'General' });
 */
export function useApi<T = unknown>(): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    error: null,
    loading: false,
  });

  const reset = useCallback(() => {
    setState({ data: null, error: null, loading: false });
  }, []);

  /**
   * Makes an API request with automatic token refresh
   */
  const request = useCallback(async (
    method: string,
    endpoint: string,
    body?: unknown,
  ): Promise<T | null> => {
    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const url = `${apiConfig.baseURL}${endpoint}`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      const token = authService.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const options: RequestInit = {
        method,
        headers,
      };

      if (body && method !== 'GET') {
        options.body = JSON.stringify(body);
      }

      let response = await fetch(url, options);

      // Handle 401 - Try token refresh
      if (response.status === 401 && token) {
        try {
          await authService.refreshAccessToken();
          // Retry with new token
          headers['Authorization'] = `Bearer ${authService.getAccessToken()}`;
          response = await fetch(url, { ...options, headers });
        } catch {
          // Refresh failed - will throw below
        }
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Request failed with status ${response.status}`);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        setState({ data: null, error: null, loading: false });
        return null;
      }

      const result = await response.json();
      const responseData = result.data ?? result;

      setState({ data: responseData as T, error: null, loading: false });
      return responseData as T;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setState((prev) => ({ ...prev, error: message, loading: false }));
      throw err;
    }
  }, []);

  // Convenience methods
  const get = useCallback(
    (endpoint: string) => request('GET', endpoint),
    [request],
  );

  const post = useCallback(
    (endpoint: string, body?: unknown) => request('POST', endpoint, body),
    [request],
  );

  const patch = useCallback(
    (endpoint: string, body?: unknown) => request('PATCH', endpoint, body),
    [request],
  );

  const del = useCallback(
    (endpoint: string) => request('DELETE', endpoint),
    [request],
  );

  return {
    ...state,
    get,
    post,
    patch,
    del,
    reset,
  };
}
