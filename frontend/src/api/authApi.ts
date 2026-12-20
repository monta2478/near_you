import { client, bareClient } from './axiosClient';

export interface RegisterPayload {
  role: 'customer' | 'mechanic';
  full_name: string;
  phone: string;
  password: string;
  area_id: number;
  address_line?: string;
  latitude?: number;
  longitude?: number;
  garage_name?: string;
  vehicle_types?: string[];
  experience_years?: number;
}

export interface LoginPayload {
  phone: string;
  password: string;
  role?: 'customer' | 'mechanic';
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  register: (payload: RegisterPayload) => client.post('/auth/register', payload),
  login: (payload: LoginPayload) => client.post('/auth/login', payload),
  adminLogin: (payload: AdminLoginPayload) => client.post('/auth/admin/login', payload),
  refresh: () => bareClient.post('/auth/refresh'),
  logout: () => bareClient.post('/auth/logout'),
  forgotPassword: (phone: string) => client.post('/auth/forgot-password', { phone }),
  verifyOtp: (phone: string, otp: string) => client.post('/auth/verify-otp', { phone, otp }),
  resetPassword: (resetToken: string, newPassword: string) =>
    client.post('/auth/reset-password', { resetToken, newPassword }),
  getMe: () => client.get('/me'),
};

export default authApi;
