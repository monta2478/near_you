import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authApi, LoginPayload, AdminLoginPayload } from '../api/authApi';
import {
  getAccessToken,
  setAccessToken,
  clearSession,
  refreshSessionSingleFlight,
} from '../api/axiosClient';

export interface User {
  id: string;
  role: 'customer' | 'mechanic' | 'admin';
  full_name: string;
  phone?: string;
  email?: string;
  area_id?: number | null;
  area_name?: string | null;
  thana_id?: number | null;
  thana_name?: string | null;
  district_id?: number | null;
  district_name?: string | null;
  address_line?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  created_at?: string;
  mechanic_profile?: {
    garage_name: string;
    vehicle_types: string[];
    experience_years: number;
    is_available: boolean;
    nid_status: 'not_submitted' | 'pending' | 'approved' | 'rejected';
  };
}

interface AuthContextType {
  user: User | null;
  isBootstrapping: boolean;
  login: (credentials: LoginPayload) => Promise<User>;
  adminLogin: (credentials: AdminLoginPayload) => Promise<User>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      const storedToken = getAccessToken();

      if (storedToken) {
        try {
          const res = await authApi.getMe();
          if (isMounted) {
            setUser(res.data.data);
            setIsBootstrapping(false);
            return;
          }
        } catch {
          // Token in sessionStorage might be expired or invalid, fall through to refresh cookie
        }
      }

      // Fallback: Attempt single-flight silent refresh using httpOnly cookie
      try {
        const { user: freshUser } = await refreshSessionSingleFlight();
        if (isMounted) {
          setUser(freshUser);
        }
      } catch {
        // Not authenticated or refresh token expired
        clearSession();
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    };

    bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials: LoginPayload): Promise<User> => {
    const res = await authApi.login(credentials);
    const { accessToken, user: loggedInUser } = res.data.data;
    setAccessToken(accessToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const adminLogin = async (credentials: AdminLoginPayload): Promise<User> => {
    const res = await authApi.adminLogin(credentials);
    const { accessToken, user: loggedInAdmin } = res.data.data;
    setAccessToken(accessToken);
    setUser(loggedInAdmin);
    return loggedInAdmin;
  };

  const logout = async (): Promise<void> => {
    const wasAdmin = user?.role === 'admin';
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors, clear client state regardless
    } finally {
      clearSession();
      setUser(null);
      window.location.assign(wasAdmin ? '/admin/login' : '/login');
    }
  };

  if (isBootstrapping) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#047857] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[#475569] font-medium text-sm">Authenticating NearYou...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, isBootstrapping, login, adminLogin, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
