import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, User, Lock, LogIn, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAdminDialog, setShowAdminDialog] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();
  const [adminLoading, setAdminLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast({ title: "שגיאה", description: "יש למלא את כל השדות", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const data = await authApi.login(username, password);
      login(data.token);
      toast({ title: "התחברת בהצלחה!", description: `ברוך הבא, ${username}` });
      navigate("/dashboard");
    } catch {
      toast({ title: "שגיאה", description: "שם משתמש או סיסמא שגויים", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // כניסת מנהל עוברת דרך השרת, כמו כל כניסה, ומקבלת טוקן עם התפקיד Admin
  const handleAdminLogin = async () => {
    if (!adminUser.trim() || !adminPass.trim()) {
      toast({ title: "שגיאה", description: "יש למלא את כל השדות", variant: "destructive" });
      return;
    }
    setAdminLoading(true);
    try {
      const data = await authApi.login(adminUser, adminPass);
      const user = login(data.token);
      if (user?.role !== "admin") {
        toast({ title: "שגיאה", description: "למשתמש הזה אין הרשאת מנהל", variant: "destructive" });
        navigate("/dashboard");
        return;
      }
      setAdminPass("");
      toast({ title: "התחברת כמנהל!", description: "ברוך הבא למערכת הניהול" });
      navigate("/admin");
    } catch {
      toast({ title: "שגיאה", description: "פרטי מנהל שגויים", variant: "destructive" });
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary to-accent p-4"
      dir="rtl"
    >
      {/* Admin Login Button - top left corner */}
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-4 left-4 text-xs text-muted-foreground gap-1"
        onClick={() => setShowAdminDialog(true)}
      >
        <Shield className="w-3 h-3" />
        כניסת מנהל
      </Button>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary shadow-lg mb-4">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">ניהול בית ספר</h1>
          <p className="text-muted-foreground mt-2">התחבר למערכת</p>
        </div>

        {/* Login Card */}
        <div className="bg-card rounded-2xl shadow-xl border border-border p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">שם משתמש</label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="הכנס שם משתמש"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pr-10 h-12 text-base"
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">סיסמא</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="הכנס סיסמא"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10 h-12 text-base"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-semibold gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  התחבר
                </>
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          © 2026 מערכת ניהול בית ספר. כל הזכויות שמורות.
        </p>
      </div>

      {/* Admin Login Dialog */}
      <Dialog open={showAdminDialog} onOpenChange={setShowAdminDialog}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>כניסת מנהל מערכת</DialogTitle>
            <DialogDescription>הכנס את פרטי המנהל</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">שם משתמש</label>
              <Input
                placeholder="שם משתמש"
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">סיסמא</label>
              <Input
                type="password"
                placeholder="סיסמא"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleAdminLogin} disabled={adminLoading}>
              <Shield className="w-4 h-4 mr-2" />
              כניסה כמנהל
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Login;
