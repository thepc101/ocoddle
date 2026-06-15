"use client";

import { useAuth } from "@/components/AuthProvider";

/**
 * Access the current player profile. Backed by AuthProvider: a Supabase cloud
 * profile when signed in, otherwise a local (guest) profile in localStorage.
 * The shape is kept stable so consumers don't care which backend is active.
 */
export function useProfile() {
  const { profile, updateProfile, refresh } = useAuth();
  return { profile, update: updateProfile, refresh };
}
