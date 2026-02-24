import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { Sun, Moon, LogOut, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ReactNode } from 'react';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleName = user?.role === 'admin' ? 'מנהל' : user?.role === 'teacher' ? 'מורה' : 'תלמיד';

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <nav className="bg-card border-b border-border shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <span className="text-lg font-bold text-foreground">ניהול בית ספר</span>
              {user && (
                <span className="text-xs text-muted-foreground block -mt-0.5">{roleName}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <span className="text-sm text-muted-foreground hidden sm:block">
                שלום, {user.name}
              </span>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="החלף ערכת נושא"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            {user && (
              <Button variant="ghost" size="icon" onClick={handleLogout} title="התנתק">
                <LogOut className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto p-4 md:p-6">{children}</main>
    </div>
  );
}
