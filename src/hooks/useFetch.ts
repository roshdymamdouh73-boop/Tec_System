import { useAuth } from '../context/AuthContext';
import { API_URL, safeJson } from '../lib/utils';

export function useFetch() {
  const { logout } = useAuth();

  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    const headers = {
      'Accept': 'application/json',
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };

    try {
      const response = await fetch(url, { ...options, headers });

      if (response.status === 401) {
        logout();
        const authError = new Error('Unauthorized');
        (authError as any).isAuthError = true;
        throw authError;
      }

      return response;
    } catch (err: any) {
      if (err.isAuthError) throw err;
      console.error(`Network error or unexpected status during fetch to ${url}:`, err);
      throw err;
    }
  };

  /**
   * Helper that fetches and safely parses JSON.
   */
  const fetchJson = async (url: string, options: RequestInit = {}) => {
    const res = await fetchWithAuth(url, options);
    if (!res.ok) {
      // Try to get error message from JSON if possible, but don't crash
      const errorData = await safeJson(res);
      const msg = errorData?.error || errorData?.message || `Status: ${res.status}`;
      throw new Error(msg);
    }
    return safeJson(res);
  };

  return { fetchWithAuth, fetchJson };
}
