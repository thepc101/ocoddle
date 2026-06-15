"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { LeagueBadge, TrophyBadge } from "@/components/Badges";

const LINKS = [
  { href: "/", label: "Play" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/profile", label: "Profile" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, status, user, signOut } = useAuth();
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#07070d]/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-black tracking-tight">
          <span className="text-xl">⚔️</span>
          <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Codemogger</span>
        </Link>

        <div className="ml-2 hidden gap-1 sm:flex">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  active ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-3">
          {profile && (
            <>
              <span className="hidden sm:block">
                <LeagueBadge trophies={profile.trophies} />
              </span>
              <TrophyBadge trophies={profile.trophies} />
            </>
          )}

          {status === "authed" ? (
            <div className="relative">
              <button
                onClick={() => setMenu((m) => !m)}
                className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-white/10"
              >
                <span className="text-lg">{profile?.avatar ?? "🦊"}</span>
                <span className="hidden text-sm font-semibold sm:block">{profile?.username}</span>
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#12121c] py-1 shadow-xl">
                    <div className="border-b border-white/10 px-3 py-2 text-xs text-white/40">{user?.email}</div>
                    <Link href="/profile" onClick={() => setMenu(false)} className="block px-3 py-2 text-sm hover:bg-white/10">
                      Profile
                    </Link>
                    <Link href="/settings" onClick={() => setMenu(false)} className="block px-3 py-2 text-sm hover:bg-white/10">
                      Settings
                    </Link>
                    <button
                      onClick={async () => {
                        setMenu(false);
                        await signOut();
                        router.push("/");
                      }}
                      className="block w-full px-3 py-2 text-left text-sm text-red-300 hover:bg-white/10"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link href="/settings" title="Settings" className="rounded-lg px-2 py-1.5 text-sm hover:bg-white/10">
                ⚙️
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
