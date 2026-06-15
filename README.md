# Codemogger — Competitive Vibecoding Battles

Two players, one prompt, two minutes. Build the coolest frontend-only website you
can, then an AI judge scores both **rendered** submissions and declares who
codemogged who.

This repo is a complete, playable build. It runs **fully offline** with
deterministic mocks, and every external dependency (Groq, Supabase, screenshots)
sits behind a clean seam — wiring them in is adding env vars / one adapter, with
no structural changes.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (game logic + sandbox CSP)
npm run build      # production build / typecheck
```

No env vars required — you can play immediately against a rating-matched bot, with
a heuristic judge.

## What works right now (no APIs)

- Matchmaking → 3-2-1 reveal (with opponent stat cards) → 2-min coding → freeze → judge → side-by-side result
- Six modes: Ranked, Casual, Speed Mog (60s), Theme Mog (daily theme), Blind Mog
  (no live preview), Remix Mog (fix a broken site)
- AI vibecoding assist (offline: scaffolds a starter; with Groq: real edits)
- **Prompt-aware opponent bot** — builds a real, prompt-tailored app (calculator, weather,
  timer, music player, Pokémon card, landing page, snake…) that sharpens as you climb
- Trophies start at **0**, cap at **10,000**; leagues (Bronze→Master), streaks, leaderboard, profile, history
- Secure execution of untrusted code + live interactive replays
- `/terms` and `/privacy` (no-tracking policy)

## Accounts, lobbies & anti-cheat

- **Accounts (Supabase Auth):** email/password sign-up with email verification + a chosen
  username. Guest play always works; signing in syncs your profile to the cloud and the global
  leaderboard. See `supabase/schema.sql` to set up the `profiles` table (RLS included), and turn
  on the Email provider with "Confirm email". Backed by `components/AuthProvider.tsx`.
- **Private lobbies (`/lobby`):** create a room, share the link, and 1v1 a friend in realtime over
  a Supabase Realtime channel (presence + broadcast, host-authoritative judging). Casual — no
  trophies. Works once Supabase is configured; otherwise the page explains and still shares links.
- **Anti-cheat:** pasting/cutting/dropping into the editor is blocked — you type it or use the
  in-app AI. Leaving your tab for 30s+ during a battle is an auto-forfeit (opponent wins); in
  lobbies this also drops you from the Realtime channel so the opponent gets the W.

## Architecture & the API seams

```
app/api/generate-prompt   → lib/services/groq.ts  (mock: lib/game/prompts.ts)
app/api/assist            → lib/services/groq.ts  (mock: lib/services/assist-fallback.ts)
app/api/judge             → lib/services/groq.ts  (mock: lib/services/judge-heuristic.ts)
app/api/screenshot        → remote service OR local Playwright (else: null, graceful)
lib/services/store.ts     → guest profile/history in localStorage
components/AuthProvider.tsx→ Supabase profile when signed in, else local store (guest)
lib/services/lobby.ts     → realtime PvP helpers (Supabase channel)
```

Each AI route uses Groq when `GROQ_API_KEY` is set and **falls back to a
deterministic mock otherwise** — so the app degrades gracefully and is testable
without a network.

### Wiring the real APIs

Copy `.env.example` → `.env.local` and fill in:

| Variable | Enables |
| --- | --- |
| `GROQ_API_KEY` (+ `GROQ_MODEL`, vision-capable) | Real prompt gen, AI assist, screenshot-aware judge |
| `SCREENSHOT_SERVICE_URL` **or** local `playwright` | Real submission screenshots for the judge |
| `NEXT_PUBLIC_SUPABASE_URL` / `..._ANON_KEY` | Accounts + email verification, global leaderboard, **realtime private lobbies** |

For local screenshots: `npm i -D playwright && npx playwright install chromium`.
For accounts/lobbies: create a Supabase project, run `supabase/schema.sql`, enable the Email
provider with "Confirm email" on, and set the two `NEXT_PUBLIC_SUPABASE_*` vars.

### The judge sees screenshots, not just code

Per the design note that drove this: the judge is **not** allowed to score from
source code alone (that rewards verbose code over better apps). `/api/judge`
sends each submission's **rendered screenshot as the primary signal** plus the
code as supporting evidence (`lib/services/groq.ts → groqJudge`). Screenshots are
produced server-side by `/api/screenshot` — see the security note below for why
client-side capture is impossible without breaking isolation.

## Security model

Untrusted player/opponent code is the main attack surface. Defenses:

1. **Null-origin iframe.** Submissions run in `<iframe sandbox="allow-scripts">`
   **without** `allow-same-origin`, forcing an opaque origin. The code cannot read
   the host's cookies, `localStorage`, or Supabase session, and cannot touch the
   parent window. (`components/Sandbox.tsx`)
2. **Strict CSP** injected into every submission document: `default-src 'none'`,
   `connect-src 'none'` (no fetch/XHR/WebSocket/beacon — enforces "no external
   APIs"), images limited to `data:`/`blob:`, and **no external or first-party
   script** may be loaded into the frame. (`lib/sandbox/template.ts`)
3. **Server-side screenshots are sandboxed too** — Playwright aborts all network
   except the one synthetic document. (`app/api/screenshot/route.ts`)
4. **Input validation** (zod) and size caps on every API route. (`lib/config.ts`)
5. **App-shell headers** (`X-Frame-Options: DENY`, `nosniff`, etc.) in
   `next.config.ts`.

> Why screenshots are server-side: the browser deliberately forbids reading the
> pixels of an opaque-origin frame (`html2canvas` throws `SecurityError`). That's
> the *same* protection that isolates the sandbox — so a secure client-side
> screenshot is impossible. Rendering server-side (Playwright / a screenshot
> service) is both the correct and the spec'd approach.

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · zod ·
Groq (optional) · Playwright (optional) · Vitest.
