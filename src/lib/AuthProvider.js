// frontend/src/lib/AuthProvider.jsx
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, clearToken, getToken, saveToken, ApiError } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  // "loading" while we check for a saved sign-in, then "signed-in" or "signed-out"
  const [status, setStatus] = useState("loading");

  const loadSession = useCallback(async () => {
    const [me, perms] = await Promise.all([
      apiFetch("/auth/me"),
      apiFetch("/auth/permissions"),
    ]);
    setUser(me?.user ?? null);
    setRoles(me?.roles ?? []);
    setPermissions(perms?.permissions ?? []);
    setStatus("signed-in");
  }, []);

  // On first load, restore a saved sign-in if there is one.
  useEffect(() => {
    if (!getToken()) {
      setStatus("signed-out");
      return;
    }
    loadSession().catch(() => {
      clearToken();
      setStatus("signed-out");
    });
  }, [loadSession]);

  const signIn = useCallback(
    async (username, password) => {
      const result = await apiFetch("/auth/login", {
        method: "POST",
        auth: false,
        body: { username, password },
      });
      saveToken(result.access_token, result.expires_at);
      try {
        await loadSession();
      } catch (err) {
        clearToken();
        setStatus("signed-out");
        throw err instanceof ApiError
          ? err
          : new ApiError("Signed in, but we could not load your account. Please try again.", 0);
      }
    },
    [loadSession]
  );

  const signOut = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* even if the server call fails, sign the person out here */
    }
    clearToken();
    setUser(null);
    setRoles([]);
    setPermissions([]);
    setStatus("signed-out");
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    await apiFetch("/auth/change-password", {
      method: "POST",
      body: { current_password: currentPassword, new_password: newPassword },
    });
  }, []);

  const value = useMemo(
    () => ({ user, roles, permissions, status, signIn, signOut, changePassword }),
    [user, roles, permissions, status, signIn, signOut, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// Best available display name from the /auth/me user object.
export function displayName(user) {
  if (!user) return "";
  return (
    user.full_name ||
    user.name ||
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username ||
    ""
  );
}