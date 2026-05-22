import React, { createContext, useContext, useEffect, useState } from "react";
import { Session, loadSession, saveSession, clearSession } from "../utils/session";

interface AuthContextType {
  session: Session | null;
  isLoading: boolean;
  signIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  updateSession: (updates: Partial<Session>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession()
      .then(setSession)
      .finally(() => setIsLoading(false));
  }, []);

  const signIn = async (s: Session) => {
    await saveSession(s);
    setSession(s);
  };

  const signOut = async () => {
    await clearSession();
    setSession(null);
  };

  const updateSession = async (updates: Partial<Session>) => {
    if (!session) return;
    const updated = { ...session, ...updates };
    await saveSession(updated);
    setSession(updated);
  };

  return (
    <AuthContext.Provider value={{ session, isLoading, signIn, signOut, updateSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}