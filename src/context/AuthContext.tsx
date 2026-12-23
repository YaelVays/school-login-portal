import { createContext, useContext, useState, type ReactNode } from 'react';
import type { UserRole, AuthUser } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  login: (token: string) => AuthUser | null;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const CLAIM_NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const CLAIM_ID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const CLAIM_ROLE = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

// הטוקן מקודד ב-base64url, והשם יכול להיות בעברית: מפענחים כ-UTF-8
function decodePayload(token: string): Record<string, unknown> {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// מפענח את הטוקן שהשרת הנפיק. מחזיר null אם הוא לא תקין או שפג תוקפו.
// האימות האמיתי נעשה בשרת: כאן רק מחליטים איזה מסך להציג.
export function decodeJWT(token: string): AuthUser | null {
  try {
    const payload = decodePayload(token);
    const exp = typeof payload.exp === 'number' ? payload.exp : 0;
    if (exp * 1000 <= Date.now()) return null;

    const id = String(payload[CLAIM_ID] ?? payload.nameid ?? '');
    const name = String(payload[CLAIM_NAME] ?? payload.unique_name ?? '');
    const role = String(payload[CLAIM_ROLE] ?? payload.role ?? '').toLowerCase();
    if (!id || !['admin', 'teacher', 'student'].includes(role)) return null;

    return { id, name, role: role as UserRole, token };
  } catch {
    return null;
  }
}

function loadStoredUser(): AuthUser | null {
  localStorage.removeItem('isAdmin'); // שארית מהכניסה הישנה, שלא עברה דרך השרת
  const token = localStorage.getItem('token');
  if (!token) return null;
  const user = decodeJWT(token);
  if (!user) localStorage.removeItem('token');
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);

  const login = (token: string) => {
    const decoded = decodeJWT(token);
    if (!decoded) {
      localStorage.removeItem('token');
      setUser(null);
      return null;
    }
    localStorage.setItem('token', token);
    setUser(decoded);
    return decoded;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
