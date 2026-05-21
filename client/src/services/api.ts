import axios from 'axios';
import { isDemoMode } from '@/lib/demoMode';
import { demoApi } from '@/mock/mockApi';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const axiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let csrfToken: string | null = null;

export const fetchCsrfToken = async () => {
  if (isDemoMode) {
    const { data } = await demoApi.get<{ csrfToken: string }>('/csrf-token');
    csrfToken = data.data.csrfToken;
    return csrfToken;
  }
  const { data } = await axiosInstance.get('/csrf-token');
  csrfToken = data.data?.csrfToken ?? data.csrfToken;
  return csrfToken;
};

if (!isDemoMode) {
  axiosInstance.interceptors.request.use(async (config) => {
    if (['post', 'put', 'patch', 'delete'].includes(config.method || '')) {
      if (!csrfToken) await fetchCsrfToken();
      if (csrfToken) config.headers['X-CSRF-Token'] = csrfToken;
    }
    return config;
  });

  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;
      if (error.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
        original._retry = true;
        try {
          await axiosInstance.post('/auth/refresh');
          csrfToken = null;
          await fetchCsrfToken();
          return axiosInstance(original);
        } catch {
          window.location.href = '/login';
        }
      }
      if (error.response?.status === 403 && error.response?.data?.message?.includes('csrf')) {
        csrfToken = null;
        await fetchCsrfToken();
        return axiosInstance(original);
      }
      return Promise.reject(error);
    }
  );
}

/** Unified API client — demo uses in-browser mock; production uses axios. */
export const api = isDemoMode
  ? demoApi
  : axiosInstance;

export default api;
