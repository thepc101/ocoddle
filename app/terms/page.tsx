import Link from "next/link";

export const metadata = { title: "Terms of Service — Codemogger" };

export default function TermsPage() {
  return (
    <article className="prose-invert mx-auto max-w-2xl pt-10 text-white/80">
      <h1 className="text-3xl font-black text-white">Terms of Service</h1>
      <p className="mt-1 text-sm text-white/40">Last updated: June 15, 2026</p>

      <p className="mt-6">
        Welcome to Codemogger (&quot;the Service&quot;). By creating an account or playing, you agree to these Terms.
        Codemogger is a casual, competitive game where players build small frontend-only websites under a time limit
        and an automated judge compares them. Please read these Terms carefully.
      </p>

      <Section title="1. Eligibility">
        You must be at least 13 years old (or the minimum digital-consent age in your country) to use the Service.
        By using Codemogger you represent that you meet this requirement.
      </Section>

      <Section title="2. Your account">
        You are responsible for activity under your account and for keeping your credentials secure. Choose a
        username that is not offensive, impersonating, or infringing. We may reclaim usernames that violate these
        Terms. Guest play is available without an account; guest progress is stored only on your device.
      </Section>

      <Section title="3. Acceptable use & fair play">
        Codemogger is meant to be a fair contest of skill. You agree not to:
        <ul className="ml-5 mt-2 list-disc space-y-1">
          <li>paste in pre-written code, use external tools, or otherwise circumvent the in-app editor and AI assist;</li>
          <li>attempt to escape the code sandbox, attack other players, or interfere with matches or judging;</li>
          <li>submit content that is illegal, hateful, harassing, sexual, or infringes someone else&apos;s rights;</li>
          <li>use bots, scripts, or automation to manipulate trophies, leaderboards, or matchmaking.</li>
        </ul>
        We may reset trophies, remove content, or suspend accounts that break these rules.
      </Section>

      <Section title="4. Your content">
        You keep ownership of the code and submissions you create. By submitting, you grant Codemogger a limited license
        to store, render, screenshot, and display your submission for the purpose of running the match, showing
        results, and letting you share them. You are responsible for what you create.
      </Section>

      <Section title="5. AI judging">
        Match results are produced by automated systems and AI models. Scores and verdicts are opinions for
        entertainment, are provided &quot;as is,&quot; and may be imperfect or inconsistent. They are not a professional
        evaluation of your skills and carry no real-world value.
      </Section>

      <Section title="6. Virtual items">
        Trophies, leagues, titles, and cosmetics have no monetary value, cannot be exchanged for money, and may be
        adjusted, reset, or discontinued at any time.
      </Section>

      <Section title="7. Disclaimers & limitation of liability">
        The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind. To the maximum extent
        permitted by law, Codemogger and its operators are not liable for any indirect, incidental, or consequential
        damages, or for any loss of data or progress, arising from your use of the Service.
      </Section>

      <Section title="8. Termination">
        You may stop using the Service at any time. We may suspend or terminate access for conduct that violates
        these Terms or harms other players or the Service.
      </Section>

      <Section title="9. Changes">
        We may update these Terms from time to time. Material changes will be reflected by the &quot;Last updated&quot; date.
        Continued use after changes means you accept the revised Terms.
      </Section>

      <p className="mt-8 text-sm text-white/50">
        See also our{" "}
        <Link href="/privacy" className="text-violet-300 hover:underline">
          Privacy Policy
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
