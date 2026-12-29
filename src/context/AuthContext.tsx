"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/config/api";

export interface User {
  _id?: string;
  id?: string;
  name?: string;
  email: string;
  role?: string;
  phone?: string;
  department?: string;
  companyId?: string | null;
  companySlug?: string | null;
  companyName?: string | null;
  status?: string;
  mfaEnabled?: boolean;
  mustChangePassword?: boolean;
  needsCompanySetup?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
}

interface AuthResult {
  success: boolean;
  error?: string;
  mfaRequired?: boolean;
  mfaSetupRequired?: boolean;
  passwordChangeRequired?: boolean;
  mfaToken?: string;
  qrCodeUrl?: string;
  message?: string;
  user?: User;
}

interface AuthContextType {
  isAuthenticated: boolean;
  authLoading: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  verifyMfa: (mfaToken: string, otp: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string, companyName?: string, siteUrl?: string) => Promise<AuthResult>;
  refreshProfile: () => Promise<User | null>;
  updateUserLocal: (partial: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  const clearSession = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("adminAuth");
      sessionStorage.removeItem("adminUser");
      sessionStorage.removeItem("adminToken");
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    const token = typeof window !== "undefined" ? sessionStorage.getItem("adminToken") : null;
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401 || res.status === 403) {
        clearSession();
        return null;
      }
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        setIsAuthenticated(true);
        sessionStorage.setItem("adminUser", JSON.stringify(data.user));
        return data.user;
      }
      return null;
    } catch (err) {
      console.error("Error fetching profile:", err);
      return null;
    }
  }, [clearSession]);

  const updateUserLocal = useCallback((partial: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      if (typeof window !== "undefined") {
        sessionStorage.setItem("adminUser", JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  useEffect(() => {
    const storedAuth = sessionStorage.getItem("adminAuth");
    const token = sessionStorage.getItem("adminToken");
    const storedUser = sessionStorage.getItem("adminUser");

    if (storedAuth === "true" && storedUser && token) {
      try {
        setIsAuthenticated(true);
        setUser(JSON.parse(storedUser));
      } catch {
        clearSession();
        setAuthLoading(false);
        return;
      }
      refreshProfile().finally(() => setAuthLoading(false));
    } else {
      clearSession();
      setAuthLoading(false);
    }
  }, [clearSession, refreshProfile]);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.passwordChangeRequired) {
          return {
            success: true,
            passwordChangeRequired: true,
            mfaToken: data.mfaToken,
            message: data.message,
          };
        }

        if (data.mfaRequired || data.mfaSetupRequired) {
          return {
            success: true,
            mfaRequired: data.mfaRequired,
            mfaSetupRequired: data.mfaSetupRequired,
            mfaToken: data.mfaToken,
            qrCodeUrl: data.qrCodeUrl,
            message: data.message,
          };
        }

        setIsAuthenticated(true);
        setUser(data.user);
        sessionStorage.setItem("adminAuth", "true");
        sessionStorage.setItem("adminUser", JSON.stringify(data.user));
        sessionStorage.setItem("adminToken", data.token);
        return { success: true, user: data.user };
      } else {
        const errorMsg = data.details ? `${data.message}: ${data.details}` : (data.message || "Invalid credentials");
        return { success: false, error: errorMsg };
      }
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: "Unable to connect to authentication server." };
    }
  };

  const verifyMfa = async (mfaToken: string, otp: string): Promise<AuthResult> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-mfa`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mfaToken, otp }),
      });

      const data = await response.json();

      if (data.success) {
        setIsAuthenticated(true);
        setUser(data.user);
        sessionStorage.setItem("adminAuth", "true");
        sessionStorage.setItem("adminUser", JSON.stringify(data.user));
        sessionStorage.setItem("adminToken", data.token);
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.message || "Invalid MFA code" };
      }
    } catch (error) {
      console.error("MFA Verify error:", error);
      return { success: false, error: "Unable to connect to authentication server." };
    }
  };

  const register = async (name: string, email: string, password: string, companyName?: string, siteUrl?: string): Promise<AuthResult> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password, companyName, siteUrl }),
      });

      const data = await response.json();

      if (data.success) {
        return { success: true, message: data.message };
      } else {
        return { success: false, error: data.message || "Registration failed" };
      }
    } catch (error) {
      console.error("Registration error:", error);
      return { success: false, error: "Unable to connect to authentication server." };
    }
  };

  const logout = useCallback(() => {
    clearSession();
    router.push("/login");
  }, [clearSession, router]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, authLoading, user, login, verifyMfa, register, refreshProfile, updateUserLocal, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
