"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const { configured, status, signIn, signUp, resetPassword } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  if (status === "authed") {
    return (
      <Center>
        <p className="text-lg font-bold">You&apos;re already locked in. 🔒</p>
        <Link href="/" className="mt-4 inline-block rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20">
          Back to lobby
        </Link>
      </Center>
    );
  }

  if (!configured) {
    return (
      <Center>
        <h1 className="text-2xl font-black">Accounts aren&apos;t set up here</h1>
        <p className="mt-2 text-white/60">
          This deployment isn&apos;t connected to Supabase yet, so sign-in is off. You can still play as a guest — your
          progress saves on this device.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold"
        >
          Play as guest
        </Link>
      </Center>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "forgot") {
        const res = await resetPassword(email.trim());
        if (res.error) return setError(res.error);
        setResetSent(true);
        return;
      }
      if (mode === "up") {
        if (username.trim().length < 3) {
          setError("Username needs at least 3 characters.");
          return;
        }
        const res = await signUp(email.trim(), password, username.trim());
        if (res.error) return setError(res.error);
        if (res.needsVerification) {
          setSent(true);
          return;
        }
        router.push("/");
      } else {
        const res = await signIn(email.trim(), password);
        if (res.error) return setError(res.error);
        router.push("/");
      }
    } finally {
      setBusy(false);
    }
  }

  if (resetSent) {
    return (
      <Center>
        <span className="text-4xl">📬</span>
        <h1 className="mt-3 text-2xl font-black">Reset link sent</h1>
        <p className="mt-2 text-white/60">
          If an account exists for <b className="text-white">{email}</b>, a password-reset link is on its way. Open it to
          set a new password.
        </p>
        <button
          onClick={() => {
            setResetSent(false);
            setMode("in");
          }}
          className="mt-5 rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20"
        >
          Back to sign in
        </button>
      </Center>
    );
  }

  if (sent) {
    return (
      <Center>
        <span className="text-4xl">📬</span>
        <h1 className="mt-3 text-2xl font-black">Check your email</h1>
        <p className="mt-2 text-white/60">
          We sent a verification link to <b className="text-white">{email}</b>. Click it to confirm your account, then
          come back and sign in.
        </p>
        <button
          onClick={() => {
            setSent(false);
            setMode("in");
          }}
          className="mt-5 rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20"
        >
          Back to sign in
        </button>
      </Center>
    );
  }

  return (
    <Center>
      <h1 className="text-2xl font-black">
        {mode === "in" ? "Welcome back" : mode === "up" ? "Create your account" : "Reset your password"}
      </h1>
      <p className="mt-1 text-sm text-white/50">
        {mode === "in"
          ? "Sign in to rank up and play private lobbies."
          : mode === "up"
            ? "Pick a name and lock in."
            : "We'll email you a link to set a new password."}
      </p>

      <form onSubmit={submit} className="mt-5 space-y-3 text-left">
        {mode === "up" && (
          <Field label="Username">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={24}
              autoComplete="username"
              placeholder="moglord_2026"
              className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
            />
          </Field>
        )}
        <Field label="Email">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
          />
        </Field>
        {mode !== "forgot" && (
          <Field label="Password">
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
            />
          </Field>
        )}

        {mode === "in" && (
          <button
            type="button"
            onClick={() => {
              setMode("forgot");
              setError(null);
            }}
            className="text-xs text-white/45 hover:text-white"
          >
            Forgot password?
          </button>
        )}

        {error && <p className="text-sm text-red-300">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? "…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}
        </button>
      </form>

      <button
        onClick={() => {
          setMode((m) => (m === "up" ? "in" : "up"));
          setError(null);
        }}
        className="mt-4 text-sm text-white/50 hover:text-white"
      >
        {mode === "up" ? "Already have an account? Sign in" : "No account? Sign up"}
      </button>

      <p className="mt-4 text-xs text-white/40">
        Or just{" "}
        <Link href="/" className="text-violet-300 hover:underline">
          play as a guest
        </Link>
        . By continuing you agree to our{" "}
        <Link href="/terms" className="text-violet-300 hover:underline">
          Terms
        </Link>{" "}
        &{" "}
        <Link href="/privacy" className="text-violet-300 hover:underline">
          Privacy Policy
        </Link>
        .
      </p>
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="rise w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/40">{label}</span>
      {children}
    </label>
  );
}
