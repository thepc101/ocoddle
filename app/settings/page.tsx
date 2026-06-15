"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Avatar } from "@/components/Avatar";
import { PlayerCard } from "@/components/PlayerCard";
import {
  ACCENTS,
  BORDERS,
  DEFAULT_ACCENT,
  DEFAULT_BORDER,
  DEFAULT_TITLE,
  isUnlocked,
  TITLES,
} from "@/lib/game/cosmetics";
import type { Player } from "@/lib/types";

const EMOJIS = [
  "🦊", "🐼", "🐸", "🦉", "🐙", "🦄", "🐲", "🦋", "🐯", "👽", "🤖", "👾",
  "🥷", "🧙", "🦾", "🛸", "⚡️", "🔮", "🎮", "🌀", "😼", "🔥", "💀", "👑",
];

export default function SettingsPage() {
  const { profile, updateProfile: update, status, updatePassword, deleteAccount, signOut } = useAuth();
  const router = useRouter();

  const [draft, setDraft] = useState<Player | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile && !draft) setDraft(profile);
  }, [profile, draft]);

  if (!profile || !draft) {
    return <div className="flex min-h-[50vh] items-center justify-center text-white/50">Loading…</div>;
  }

  const trophies = profile.trophies;
  function set<K extends keyof Player>(key: K, value: Player[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    setSaved(false);
  }

  function save() {
    if (!draft) return;
    const name = draft.username.trim().slice(0, 24) || profile!.username;
    update({ ...draft, username: name });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="grid gap-8 pt-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black">Settings</h1>
          <p className="mt-1 text-sm text-white/50">
            Customize your look. {status === "authed" ? "Changes sync to your account." : "Sign in to save these to the cloud."}
          </p>
        </div>

        {/* Identity */}
        <Section title="Identity">
          <Label>Username</Label>
          <input
            value={draft.username}
            onChange={(e) => set("username", e.target.value)}
            maxLength={24}
            className="w-full max-w-sm rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
          />

          <Label className="mt-4">Bio</Label>
          <textarea
            value={draft.bio ?? ""}
            onChange={(e) => set("bio", e.target.value.slice(0, 140))}
            maxLength={140}
            rows={2}
            placeholder="Say something moggy (140 chars)"
            className="w-full max-w-sm resize-none rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-violet-400/50"
          />

          <Label className="mt-4">Avatar</Label>
          <div className="flex max-w-md flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                onClick={() => set("avatar", e)}
                className={`grid h-10 w-10 place-items-center rounded-lg text-xl transition ${
                  draft.avatar === e ? "bg-violet-500/30 ring-2 ring-violet-400" : "bg-white/5 hover:bg-white/10"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </Section>

        {/* Accent */}
        <Section title="Accent color">
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => {
              const unlocked = isUnlocked(a, trophies);
              const active = (draft.accent ?? DEFAULT_ACCENT) === a.key;
              return (
                <button
                  key={a.key}
                  disabled={!unlocked}
                  onClick={() => set("accent", a.key)}
                  title={unlocked ? a.label : `Unlocks at ${a.unlock} 🏆`}
                  className={`relative h-10 w-10 rounded-full transition ${active ? "ring-2 ring-white" : ""} ${
                    unlocked ? "" : "opacity-30"
                  }`}
                  style={{ background: a.color }}
                >
                  {!unlocked && <span className="absolute inset-0 grid place-items-center text-xs">🔒</span>}
                </button>
              );
            })}
          </div>
        </Section>

        {/* Border */}
        <Section title="Avatar border">
          <div className="flex flex-wrap gap-3">
            {BORDERS.map((b) => {
              const unlocked = isUnlocked(b, trophies);
              const active = (draft.border ?? DEFAULT_BORDER) === b.key;
              return (
                <button
                  key={b.key}
                  disabled={!unlocked}
                  onClick={() => set("border", b.key)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition ${
                    active ? "border-violet-400 bg-violet-500/10" : "border-white/10 hover:border-white/25"
                  } ${unlocked ? "" : "opacity-40"}`}
                >
                  <Avatar player={{ avatar: draft.avatar, accent: draft.accent, border: b.key }} size={40} />
                  <span className="text-xs text-white/60">{unlocked ? b.label : `🔒 ${b.unlock}`}</span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* Title */}
        <Section title="Title">
          <div className="flex flex-wrap gap-2">
            {TITLES.map((t) => {
              const unlocked = isUnlocked(t, trophies);
              const active = (draft.title ?? DEFAULT_TITLE) === t.key;
              return (
                <button
                  key={t.key}
                  disabled={!unlocked}
                  onClick={() => set("title", t.key)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    active ? "border-violet-400 bg-violet-500/15 text-white" : "border-white/10 text-white/60 hover:text-white"
                  } ${unlocked ? "" : "opacity-40"}`}
                >
                  {unlocked ? t.label : `🔒 ${t.label} · ${t.unlock}🏆`}
                </button>
              );
            })}
          </div>
        </Section>

        <div className="flex items-center gap-3">
          <button
            onClick={save}
            className="rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold text-white transition hover:brightness-110"
          >
            Save changes
          </button>
          {saved && <span className="text-sm text-emerald-300">Saved ✓</span>}
        </div>

        {/* Account */}
        <AccountSection
          authed={status === "authed"}
          onPassword={updatePassword}
          onDelete={async () => {
            const res = await deleteAccount();
            if (!res.error) router.push("/");
            return res;
          }}
          onSignOut={async () => {
            await signOut();
            router.push("/");
          }}
        />
      </div>

      {/* Live preview */}
      <div className="lg:sticky lg:top-20 lg:self-start">
        <Label>Preview</Label>
        <PlayerCard player={draft} side="you" />
      </div>
    </div>
  );
}

function AccountSection({
  authed,
  onPassword,
  onDelete,
  onSignOut,
}: {
  authed: boolean;
  onPassword: (pw: string) => Promise<{ error?: string }>;
  onDelete: () => Promise<{ error?: string }>;
  onSignOut: () => Promise<void>;
}) {
  const [pw, setPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [delMsg, setDelMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authed) {
    return (
      <Section title="Account">
        <p className="text-sm text-white/50">
          You&apos;re playing as a guest. <a href="/login" className="text-violet-300 hover:underline">Sign in</a> to
          enable password &amp; account management and sync your progress.
        </p>
      </Section>
    );
  }

  async function changePw() {
    if (pw.length < 6) return setPwMsg("Password must be at least 6 characters.");
    setBusy(true);
    setPwMsg(null);
    const res = await onPassword(pw);
    setBusy(false);
    setPw("");
    setPwMsg(res.error ? res.error : "Password updated ✓");
  }

  async function del() {
    if (!confirm("Permanently delete your account, profile, and stats? This cannot be undone.")) return;
    setBusy(true);
    setDelMsg(null);
    const res = await onDelete();
    setBusy(false);
    if (res.error) setDelMsg(res.error);
  }

  return (
    <Section title="Account">
      <Label>Change password</Label>
      <div className="flex max-w-sm gap-2">
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="New password"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none focus:border-violet-400/50"
        />
        <button onClick={changePw} disabled={busy} className="rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20 disabled:opacity-50">
          Update
        </button>
      </div>
      {pwMsg && <p className="mt-1 text-sm text-white/60">{pwMsg}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={onSignOut} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
          Sign out
        </button>
        <button
          onClick={del}
          disabled={busy}
          className="rounded-lg border border-red-400/40 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
        >
          Delete account
        </button>
      </div>
      {delMsg && <p className="mt-1 text-sm text-red-300">{delMsg}</p>}
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/40">{title}</h2>
      {children}
    </section>
  );
}

function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mb-1.5 block text-xs font-semibold uppercase tracking-wide text-white/40 ${className}`}>{children}</div>;
}
