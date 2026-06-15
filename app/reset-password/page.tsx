"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function ResetPasswordPage() {
  const { configured, updatePassword } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    setError(null);
    const res = await updatePassword(password);
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(true);
    setTimeout(() => router.push("/login"), 1500);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="rise w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        {!configured ? (
          <p className="text-white/60">Accounts aren&apos;t configured on this deployment.</p>
        ) : done ? (
          <>
            <span className="text-4xl">✅</span>
            <h1 className="mt-3 text-2xl font-black">Password updated</h1>
            <p className="mt-2 text-white/60">Redirecting you to sign in…</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-black">Set a new password</h1>
            <p className="mt-1 text-sm text-white/50">
              Open this page from the reset link we emailed you, then choose a new password.
            </p>
            <form onSubmit={submit} className="mt-5 space-y-3 text-left">
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
              />
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
              />
              {error && <p className="text-sm text-red-300">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {busy ? "…" : "Update password"}
              </button>
            </form>
            <Link href="/login" className="mt-4 inline-block text-sm text-white/50 hover:text-white">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
