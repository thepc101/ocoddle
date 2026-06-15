"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { clampTrophies } from "@/lib/config";
import { getStore, STORE_EVENT } from "@/lib/services/store";
import { getSupabase, isSupabaseConfigured } from "@/lib/services/supabase";
import type { Player } from "@/lib/types";

type Status = "loading" | "guest" | "authed";

interface AuthUser {
  id: string;
  email: string | null;
}

interface AuthContextValue {
  configured: boolean;
  status: Status;
  user: AuthUser | null;
  profile: Player | null;
  signUp: (email: string, password: string, username: string) => Promise<{ error?: string; needsVerification?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (p: Player) => void;
  refresh: () => void;
  /** Send a password-reset email (link lands on /reset-password). */
  resetPassword: (email: string) => Promise<{ error?: string }>;
  /** Set a new password for the currently authenticated session. */
  updatePassword: (password: string) => Promise<{ error?: string }>;
  /** Permanently delete the account + cloud profile. Requires the server route. */
  deleteAccount: () => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AVATARS = ["🦊", "🐼", "🐸", "🦉", "🐙", "🦄", "🐲", "🦋", "🐯", "👽"];

function rowToPlayer(row: Record<string, unknown>, fallbackId: string): Player {
  return {
    id: (row.id as string) ?? fallbackId,
    username: (row.username as string) ?? "Player",
    avatar: (row.avatar as string) ?? "🦊",
    trophies: clampTrophies((row.trophies as number) ?? 0),
    wins: (row.wins as number) ?? 0,
    losses: (row.losses as number) ?? 0,
    streak: (row.streak as number) ?? 0,
    accent: (row.accent as string) ?? undefined,
    border: (row.border as string) ?? undefined,
    title: (row.title as string) ?? undefined,
    bio: (row.bio as string) ?? undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [status, setStatus] = useState<Status>(configured ? "loading" : "guest");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Player | null>(null);
  const mounted = useRef(true);

  // Load (or create) the cloud profile row for an authenticated user.
  const loadCloudProfile = useCallback(async (u: AuthUser, usernameHint?: string) => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
    if (!mounted.current) return;
    if (data) {
      setProfile(rowToPlayer(data, u.id));
      return;
    }
    // First login — create a starter row.
    const username = (usernameHint || u.email?.split("@")[0] || "player").slice(0, 24);
    const fresh: Player = {
      id: u.id,
      username,
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      trophies: 0,
      wins: 0,
      losses: 0,
      streak: 0,
    };
    await sb.from("profiles").upsert({
      id: fresh.id,
      username: fresh.username,
      avatar: fresh.avatar,
      trophies: 0,
      wins: 0,
      losses: 0,
      streak: 0,
    });
    if (mounted.current) setProfile(fresh);
  }, []);

  // ---- Guest mode: back the profile with localStorage ----
  useEffect(() => {
    mounted.current = true;
    if (configured) return;
    const sync = () => setProfile(getStore().getProfile());
    sync();
    window.addEventListener(STORE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      mounted.current = false;
      window.removeEventListener(STORE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [configured]);

  // ---- Configured: track the Supabase session ----
  useEffect(() => {
    if (!configured) return;
    mounted.current = true;
    const sb = getSupabase()!;

    sb.auth.getSession().then(({ data }) => {
      if (!mounted.current) return;
      const session = data.session;
      if (session?.user) {
        const u = { id: session.user.id, email: session.user.email ?? null };
        setUser(u);
        setStatus("authed");
        void loadCloudProfile(u, session.user.user_metadata?.username as string | undefined);
      } else {
        setStatus("guest");
        setProfile(getStore().getProfile()); // play as guest until they sign in
      }
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!mounted.current) return;
      if (session?.user) {
        const u = { id: session.user.id, email: session.user.email ?? null };
        setUser(u);
        setStatus("authed");
        void loadCloudProfile(u, session.user.user_metadata?.username as string | undefined);
      } else {
        setUser(null);
        setStatus("guest");
        setProfile(getStore().getProfile());
      }
    });

    return () => {
      mounted.current = false;
      sub.subscription.unsubscribe();
    };
  }, [configured, loadCloudProfile]);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "Sign-in isn't configured on this deployment." };
    const redirect = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { username: username.slice(0, 24) }, emailRedirectTo: redirect },
    });
    if (error) return { error: error.message };
    // With email confirmation on, there's no session yet until they verify.
    return { needsVerification: !data.session };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "Sign-in isn't configured on this deployment." };
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    setUser(null);
    setStatus("guest");
    setProfile(getStore().getProfile());
  }, []);

  const updateProfile = useCallback(
    (p: Player) => {
      const next = { ...p, trophies: clampTrophies(p.trophies) };
      setProfile(next);
      if (status === "authed" && user) {
        const sb = getSupabase();
        // Best-effort cloud write; UI already reflects the change optimistically.
        void sb
          ?.from("profiles")
          .update({
            username: next.username,
            avatar: next.avatar,
            trophies: next.trophies,
            wins: next.wins,
            losses: next.losses,
            streak: next.streak,
            accent: next.accent ?? null,
            border: next.border ?? null,
            title: next.title ?? null,
            bio: next.bio ?? null,
          })
          .eq("id", user.id);
      } else {
        getStore().saveProfile(next);
      }
    },
    [status, user],
  );

  const refresh = useCallback(() => {
    if (status === "authed" && user) {
      void loadCloudProfile(user);
    } else {
      setProfile(getStore().getProfile());
    }
  }, [status, user, loadCloudProfile]);

  const resetPassword = useCallback(async (email: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "Accounts aren't configured on this deployment." };
    const redirect = typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect });
    return error ? { error: error.message } : {};
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const sb = getSupabase();
    if (!sb) return { error: "Accounts aren't configured on this deployment." };
    const { error } = await sb.auth.updateUser({ password });
    return error ? { error: error.message } : {};
  }, []);

  const deleteAccount = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return { error: "Accounts aren't configured on this deployment." };
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { error: "Not signed in." };
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { error: body.error || `Delete failed (${res.status})` };
      }
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Delete failed" };
    }
    await sb.auth.signOut();
    setUser(null);
    setStatus("guest");
    setProfile(getStore().getProfile());
    return {};
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured, status, user, profile,
      signUp, signIn, signOut, updateProfile, refresh,
      resetPassword, updatePassword, deleteAccount,
    }),
    [configured, status, user, profile, signUp, signIn, signOut, updateProfile, refresh, resetPassword, updatePassword, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
