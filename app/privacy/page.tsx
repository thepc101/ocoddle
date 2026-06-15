import Link from "next/link";

export const metadata = { title: "Privacy Policy — Codemogger" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl pt-10 text-white/80">
      <h1 className="text-3xl font-black text-white">Privacy Policy</h1>
      <p className="mt-1 text-sm text-white/40">Last updated: June 15, 2026</p>

      <div className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-emerald-100">
        <strong>The short version:</strong> we don&apos;t track you. No analytics, no advertising, no third-party
        trackers, no selling your data. We only store what&apos;s needed to run the game.
      </div>

      <Section title="1. What we store">
        <ul className="ml-5 mt-2 list-disc space-y-1">
          <li>
            <strong>Guest play:</strong> your profile and battle history are stored only in your browser&apos;s local
            storage, on your device. We never receive them.
          </li>
          <li>
            <strong>If you create an account:</strong> we store your email (for sign-in and verification), a chosen
            username, an avatar, and your game stats (trophies, wins, losses, streak). Authentication is handled by
            Supabase.
          </li>
          <li>
            <strong>During a match:</strong> your submission&apos;s code and a screenshot are processed transiently to
            render results and produce an AI verdict. We do not persist match screenshots.
          </li>
        </ul>
      </Section>

      <Section title="2. What we DON'T do">
        <ul className="ml-5 mt-2 list-disc space-y-1">
          <li>No analytics or telemetry SDKs.</li>
          <li>No advertising or ad networks.</li>
          <li>No third-party tracking cookies or fingerprinting.</li>
          <li>No selling, renting, or sharing of personal data with data brokers.</li>
        </ul>
      </Section>

      <Section title="3. Cookies & local storage">
        We use only what&apos;s functionally necessary: local storage to save your guest progress and preferences, and
        (if you sign in) a secure session token to keep you logged in. No tracking cookies.
      </Section>

      <Section title="4. Service providers">
        If accounts are enabled, we use Supabase to handle authentication and store your profile, and an AI provider
        (Groq) to generate prompts and judge matches. Your submission code/screenshots may be sent to the AI provider
        solely to produce a verdict. These providers process data on our behalf under their own terms.
      </Section>

      <Section title="5. Your choices & rights">
        You can play entirely as a guest without giving us any personal information. If you have an account, you can
        edit your username and profile in Settings, reset your local data from the profile page, and permanently delete
        your account and all associated profile data at any time from Settings → Account → Delete account.
      </Section>

      <Section title="6. Children">
        Codemogger is not directed to children under 13, and we do not knowingly collect personal information from them.
      </Section>

      <Section title="7. Changes">
        If this policy changes, we&apos;ll update the &quot;Last updated&quot; date above. We&apos;ll keep the &quot;we don&apos;t track
        you&quot; promise central to how Codemogger works.
      </Section>

      <p className="mt-8 text-sm text-white/50">
        See also our{" "}
        <Link href="/terms" className="text-violet-300 hover:underline">
          Terms of Service
        </Link>
        .
      </p>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold text-white">{title}</h2>
      <div className="mt-1.5 leading-relaxed">{children}</div>
    </section>
  );
}
