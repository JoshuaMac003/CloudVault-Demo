import api from './api';
import { User } from '@/store/authStore';

type AuthResponse = { data: { user: User } };

export const authService = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post<AuthResponse>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  getMe: () => api.get<AuthResponse>('/auth/me'),

  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),

  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),

  resendVerification: () => api.post('/auth/resend-verification'),
};
