import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useApiConfig } from "@/lib/api-config";

interface User {
  id: string;
  email?: string;
  name?: string;
  role: string;
  subscription_status: string;
  subscription_plan: string;
  total_tokens?: number;
  available_prompts?: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  register: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => void;
  loginWithGithub: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { restoreSavedEndpoint, apiBase } = useApiConfig();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      // Add cache-busting query param and no-cache header
      const res = await fetch(`${apiBase}/auth/me?_=${Date.now()}`, {
        credentials: "include",
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          const userData = {
            id: data.user_id,
            email: data.email,
            name: data.name,
            role: data.role,
            subscription_status: data.subscription_status,
            subscription_plan: data.subscription_plan,
            total_tokens: data.total_tokens,
            available_prompts: data.available_prompts,
          };
          setUser(userData);
          if (data.role === "admin") restoreSavedEndpoint();
          return;
        }
      }
      setUser(null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [apiBase, restoreSavedEndpoint]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${apiBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        const userData = {
          id: data.user.id,
          email: data.user.email,
          role: data.user.role,
          subscription_status: data.user.subscription_status,
          name: data.user.name,
          subscription_plan: data.user.subscription_plan,
          available_prompts: data.user.available_prompts,
        };
        setUser(userData);
        if (data.user.role === "admin") restoreSavedEndpoint();
        return { success: true };
      }
      return { success: false, error: data.error || "Login failed" };
    } catch {
      return { success: false, error: "Network error" };
    }
  };

  const register = async (email: string, password: string) => {
    try {
      const res = await fetch(`${apiBase}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) return { success: true };
      return { success: false, error: data.error || "Registration failed" };
    } catch {
      return { success: false, error: "Network error" };
    }
  };

  const loginWithGoogle = () => {
    window.location.href = `${apiBase}/auth/login/google?next=${encodeURIComponent(window.location.origin + "/web")}`;
  };

  const loginWithGithub = () => {
    window.location.href = `${apiBase}/auth/login/github?next=${encodeURIComponent(window.location.origin + "/web")}`;
  };

  const logout = async () => {
    try {
      await fetch(`${apiBase}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Logout failed", e);
    }

    // Preserve the newly selected API endpoint across the wipe
    const savedEndpoint = localStorage.getItem("cobuild_api_endpoint");

    localStorage.clear();
    sessionStorage.clear();

    if (savedEndpoint)
      localStorage.setItem("cobuild_api_endpoint", savedEndpoint);

    setUser(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        loginWithGithub,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
