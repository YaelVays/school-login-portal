import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { UserRole, AuthUser } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  login: (token: string) => void;
  loginAsAdmin: () => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Decode .NET JWT claims
function decodeJWT(token: string): { name: string; role: UserRole } {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const name =
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
      payload.name ||
      payload.unique_name ||
      '';
    const role = (
      payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      payload.role ||
      'student'
    ).toLowerCase() as UserRole;
    return { name, role };
  } catch {
    return { name: '', role: 'student' };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const adminFlag = localStorage.getItem('isAdmin');
    const token = localStorage.getItem('token');
    if (adminFlag === 'true') {
      setUser({ name: 'מנהל המערכת', role: 'admin', token: '' });
    } else if (token) {
      const decoded = decodeJWT(token);
      if (decoded.name) {
        setUser({ ...decoded, token });
      } else {
        localStorage.removeItem('token');
      }
    }
  }, []);

  const login = (token: string) => {
    localStorage.setItem('token', token);
    localStorage.removeItem('isAdmin');
    const decoded = decodeJWT(token);
    setUser({ ...decoded, token });
  };

  const loginAsAdmin = () => {
    localStorage.setItem('isAdmin', 'true');
    localStorage.removeItem('token');
    setUser({ name: 'מנהל המערכת', role: 'admin', token: '' });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdmin');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, loginAsAdmin, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
