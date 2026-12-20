import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const ACCESS_TOKEN_KEY = 'ny_at';

export const getAccessToken = (): string | null => {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
};

export const setAccessToken = (token: string): void => {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
};

export const clearSession = (): void => {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
};

// Separate bare axios instance for refresh token calls (prevents infinite interceptor loops)
export const bareClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

// Primary axios instance with request/response interceptors
export const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

// Request interceptor: attach Bearer token from sessionStorage
client.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Single-flight refresh promise shared across interceptors and AuthContext bootstrap
let refreshSessionPromise: Promise<{ accessToken: string; user: any }> | null = null;

export const refreshSessionSingleFlight = (): Promise<{ accessToken: string; user: any }> => {
  if (!refreshSessionPromise) {
    refreshSessionPromise = bareClient
      .post('/auth/refresh')
      .then((response) => {
        const { accessToken, user } = response.data.data;
        setAccessToken(accessToken);
        return { accessToken, user };
      })
      .finally(() => {
        refreshSessionPromise = null;
      });
  }
  return refreshSessionPromise;
};

// Response interceptor: single-flight 401 handler
client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Don't intercept auth routes (login, admin/login, register, forgot-password, refresh)
    const isAuthCall = originalRequest?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthCall) {
      originalRequest._retry = true;

      try {
        const { accessToken } = await refreshSessionSingleFlight();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return client(originalRequest);
      } catch (refreshErr) {
        clearSession();
        const pathname = window.location.pathname;
        const targetLogin = pathname.startsWith('/admin') ? '/admin/login' : '/login';
        if (pathname !== '/login' && pathname !== '/admin/login') {
          window.location.assign(targetLogin);
        }
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export default client;
