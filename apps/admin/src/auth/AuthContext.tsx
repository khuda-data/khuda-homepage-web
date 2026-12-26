import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { apiPost, clearToken, setToken, setUnauthorizedHandler } from "@/lib/apiClient";

interface AdminUser {
  email: string;
  name: string | null;
  // admin(운영진) 또는 super(최종 관리자). 예전에 저장된 값에는 없을 수 있다.
  role?: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  isAuthenticated: boolean;
  // 최종 관리자(KHUDA 공식 계정)인지. 종합 순위, 채점 마감, 합격 처리에 쓴다.
  isSuper: boolean;
  isLoading: boolean;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => void;
}

const USER_KEY = "khuda-admin-user";

interface LoginResponse {
  access_token: string;
  admin: { email: string; name: string | null; role?: string };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    setUser(null);
    clearToken();
    localStorage.removeItem(USER_KEY);
  }, []);

  useEffect(() => {
    // 401(세션 만료)이면 자동 로그아웃한다.
    setUnauthorizedHandler(logout);
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch {
      // 손상된 값은 무시
    }
    setIsLoading(false);
  }, [logout]);

  const loginWithGoogle = async (idToken: string) => {
    const data = await apiPost<LoginResponse>("/api/admin/auth/google", { id_token: idToken });
    setToken(data.access_token);
    const nextUser = { email: data.admin.email, name: data.admin.name, role: data.admin.role ?? "admin" };
    setUser(nextUser);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isSuper: user?.role === "super", isLoading, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
