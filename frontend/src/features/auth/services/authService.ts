import { apiClient } from '@/lib/axios';
import type { User } from '@/types/api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface UpdateProfilePayload {
  name: string;
  email: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/register', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/login', payload);
    return data;
  },

  async logout(): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>('/logout');
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    const { data } = await apiClient.get<{ user: User }>('/me');
    return data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<{ message: string; user: User }> {
    const { data } = await apiClient.put<{ message: string; user: User }>('/me', payload);
    return data;
  },
};
