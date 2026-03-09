import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { BookOpen, Loader2, User, Trash2 } from "lucide-react";

interface SavedProfile {
  email: string;
  savedAt: number;
}

const SAVED_PROFILES_KEY = "lns_saved_profiles";
const REMEMBERED_CREDENTIALS_KEY = "lns_remembered_credentials";

function getSavedProfiles(): SavedProfile[] {
  try {
    const saved = localStorage.getItem(SAVED_PROFILES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveProfile(email: string) {
  const profiles = getSavedProfiles().filter(p => p.email !== email);
  profiles.unshift({ email, savedAt: Date.now() });
  // Keep only last 5 profiles
  localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(profiles.slice(0, 5)));
}

function removeProfile(email: string) {
  const profiles = getSavedProfiles().filter(p => p.email !== email);
  localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(profiles));
  // Also remove remembered credentials if any
  try {
    const remembered = localStorage.getItem(REMEMBERED_CREDENTIALS_KEY);
    if (remembered) {
      const creds = JSON.parse(remembered);
      if (creds.email === email) {
        localStorage.removeItem(REMEMBERED_CREDENTIALS_KEY);
      }
    }
  } catch (e) {
    void e;
  }
}

function getRememberedCredentials(): { email: string; password: string } | null {
  try {
    const saved = localStorage.getItem(REMEMBERED_CREDENTIALS_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function saveRememberedCredentials(email: string, password: string) {
  localStorage.setItem(REMEMBERED_CREDENTIALS_KEY, JSON.stringify({ email, password }));
}

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [showSavedProfiles, setShowSavedProfiles] = useState(true);
  const { signIn, signUp } = useAuth();

  useEffect(() => {
    setSavedProfiles(getSavedProfiles());
    
    // Check for remembered credentials
    const remembered = getRememberedCredentials();
    if (remembered) {
      setEmail(remembered.email);
      setPassword(remembered.password);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
        saveProfile(email);
        if (rememberMe) {
          saveRememberedCredentials(email, password);
        }
        toast({ title: "Bem-vindo de volta!" });
      } else {
        await signUp(email, password);
        saveProfile(email);
        if (rememberMe) {
          saveRememberedCredentials(email, password);
        }
        toast({ title: "Conta criada com sucesso!" });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro desconhecido",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (profileEmail: string) => {
    // Check if we have remembered credentials for this email
    const remembered = getRememberedCredentials();
    if (remembered && remembered.email === profileEmail) {
      setLoading(true);
      try {
        await signIn(remembered.email, remembered.password);
        toast({ title: "Bem-vindo de volta!" });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Erro no login rápido",
          description: "Senha salva expirou. Digite novamente.",
        });
        setEmail(profileEmail);
        setShowSavedProfiles(false);
      } finally {
        setLoading(false);
      }
    } else {
      // Just fill the email
      setEmail(profileEmail);
      setShowSavedProfiles(false);
    }
  };

  const handleRemoveProfile = (e: React.MouseEvent, profileEmail: string) => {
    e.stopPropagation();
    removeProfile(profileEmail);
    setSavedProfiles(getSavedProfiles());
    toast({ title: "Perfil removido" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/20 mb-4">
            <BookOpen className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-serif font-semibold text-gradient">
            Light Novel Studio
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {isLogin ? "Entre para continuar suas histórias" : "Crie sua conta e comece a escrever"}
          </p>
        </div>

        {/* Saved Profiles for Quick Login */}
        {isLogin && savedProfiles.length > 0 && showSavedProfiles && (
          <div className="mb-4 p-4 bg-card rounded-2xl border border-border">
            <p className="text-sm text-muted-foreground mb-3">Entrar como:</p>
            <div className="space-y-2">
              {savedProfiles.map((profile) => {
                const hasRemembered = getRememberedCredentials()?.email === profile.email;
                return (
                  <div
                    key={profile.email}
                    className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group"
                    onClick={() => handleQuickLogin(profile.email)}
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{profile.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {hasRemembered ? "Clique para entrar" : "Clique para preencher"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => handleRemoveProfile(e, profile.email)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowSavedProfiles(false)}
              className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Usar outro email
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6 bg-card rounded-2xl border border-border">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
              className="bg-background"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="bg-background"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="remember"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
            />
            <Label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
              Lembrar meu login neste dispositivo
            </Label>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : null}
            {isLogin ? "Entrar" : "Criar conta"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setShowSavedProfiles(true); }}
              className="text-primary hover:underline"
            >
              {isLogin ? "Criar conta" : "Entrar"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
