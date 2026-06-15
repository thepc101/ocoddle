# Deploying Codemogger (Vercel + Supabase)

The app runs with **zero config** (guest mode + mock AI). To enable accounts,
the global leaderboard, private lobbies, real AI, and screenshots, set the env
vars below.

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Codemogger"
git branch -M main
git remote add origin https://github.com/thepc101/ocoddle.git
git push -u origin main
```

(If the remote already has commits, use `git pull --rebase origin main` first, or
`git push -u origin main --force` to overwrite — only if you intend to.)

## 2. Import into Vercel

1. vercel.com → **Add New… → Project** → import `thepc101/ocoddle`.
2. Framework preset auto-detects **Next.js**. Build command `next build`, output
   handled automatically. No changes needed.
3. Add the environment variables below (Settings → Environment Variables), then
   **Deploy**.

## 3. Environment variables

Set these in Vercel for **Production** (and Preview if you want it there too).
All are optional — omit a group to keep that feature in its fallback mode.

| Variable | Scope | Needed for | If omitted |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Accounts, leaderboard, lobbies | Guest mode (local only) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Accounts, leaderboard, lobbies | Guest mode |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Account deletion (`/api/account/delete`) | Delete button returns "not configured" |
| `GROQ_API_KEY` | **Secret** | Real prompts / AI assist / screenshot-aware judge | Deterministic mocks |
| `GROQ_MODEL` | Secret | Pin a vision model | `meta-llama/llama-4-scout-17b-16e-instruct` |
| `SCREENSHOT_SERVICE_URL` | Secret | Real submission screenshots in prod | Judge falls back to code + live render |
| `SCREENSHOT_SERVICE_TOKEN` | Secret | Auth for the screenshot service | — |

> ⚠️ **Never** prefix secrets with `NEXT_PUBLIC_` — that exposes them to the browser.
> Only the two `NEXT_PUBLIC_SUPABASE_*` values are meant to be public (the anon key
> is safe to ship; it's gated by Row Level Security).

### Screenshots on Vercel

Local Playwright **does not run** on Vercel's serverless runtime (no browser
binary). For real screenshots in production, point `SCREENSHOT_SERVICE_URL` at a
hosted headless-browser endpoint (e.g. Browserless, a small Render/Fly service,
or your own) that accepts `{ html, width, height }` and returns `{ dataUrl }`.
Without it, the judge gracefully uses code + the live side-by-side render.

## 4. Supabase setup (for accounts/lobbies)

1. Create a project at supabase.com. Copy **Project URL** and **anon key**
   (Settings → API) into the two `NEXT_PUBLIC_SUPABASE_*` vars, and the
   **service_role** key into `SUPABASE_SERVICE_ROLE_KEY`.
2. SQL Editor → run [`supabase/schema.sql`](supabase/schema.sql) (creates the
   `profiles` table + Row Level Security).
3. **Authentication → Providers → Email**: enable it, turn **Confirm email** ON.
4. **Authentication → URL Configuration**:
   - **Site URL**: `https://<your-app>.vercel.app`
   - **Redirect URLs**: add `https://<your-app>.vercel.app/**`
     (needed so email-verification and password-reset links return to your app;
     `/reset-password` handles the recovery link).
5. Redeploy if you added env vars after the first deploy.

## 5. Verify after deploy

- Home loads, you can play a battle as a guest.
- Sign up → receive verification email → confirm → sign in.
- Forgot password → reset email → `/reset-password` sets a new password.
- Settings → customize, change password, **Delete account** removes the user.
- Open a `/lobby` link in two browsers to test realtime 1v1.
