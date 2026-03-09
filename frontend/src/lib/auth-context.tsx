"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

interface User {
  id: number;
  email: string;
  role?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isImpersonating: boolean;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  startImpersonation: (token: string, user: User) => void;
  stopImpersonation: () => void;
}

const AuthContext = createContext<AuthState>({
  user: null,
  token: null,
  isLoading: true,
  isImpersonating: false,
  setAuth: () => {},
  logout: () => {},
  startImpersonation: () => {},
  stopImpersonation: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Restore auth state from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("ll_token");
    const savedUser = localStorage.getItem("ll_user");
    const impersonating = localStorage.getItem("ll_impersonating") === "true";

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
        setIsImpersonating(impersonating);
      } catch {
        localStorage.removeItem("ll_token");
        localStorage.removeItem("ll_user");
        localStorage.removeItem("ll_impersonating");
      }
    }
    setIsLoading(false);
  }, []);

  const setAuth = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem("ll_token", newToken);
    localStorage.setItem("ll_user", JSON.stringify(newUser));
    localStorage.removeItem("ll_impersonating");
    localStorage.removeItem("ll_original_token");
    localStorage.removeItem("ll_original_user");
    setToken(newToken);
    setUser(newUser);
    setIsImpersonating(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("ll_token");
    localStorage.removeItem("ll_user");
    localStorage.removeItem("ll_impersonating");
    localStorage.removeItem("ll_original_token");
    localStorage.removeItem("ll_original_user");
    setToken(null);
    setUser(null);
    setIsImpersonating(false);
  }, []);

  // Impersonation: save current admin creds, switch to target user
  const startImpersonation = useCallback((impToken: string, impUser: User) => {
    // Save original admin session
    const currentToken = localStorage.getItem("ll_token");
    const currentUser = localStorage.getItem("ll_user");
    if (currentToken) localStorage.setItem("ll_original_token", currentToken);
    if (currentUser) localStorage.setItem("ll_original_user", currentUser);

    localStorage.setItem("ll_token", impToken);
    localStorage.setItem("ll_user", JSON.stringify(impUser));
    localStorage.setItem("ll_impersonating", "true");
    setToken(impToken);
    setUser(impUser);
    setIsImpersonating(true);
  }, []);

  // Restore original admin session
  const stopImpersonation = useCallback(() => {
    const origToken = localStorage.getItem("ll_original_token");
    const origUser = localStorage.getItem("ll_original_user");

    if (origToken && origUser) {
      localStorage.setItem("ll_token", origToken);
      localStorage.setItem("ll_user", origUser);
      setToken(origToken);
      setUser(JSON.parse(origUser));
    }

    localStorage.removeItem("ll_impersonating");
    localStorage.removeItem("ll_original_token");
    localStorage.removeItem("ll_original_user");
    setIsImpersonating(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, isImpersonating, setAuth, logout, startImpersonation, stopImpersonation }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
