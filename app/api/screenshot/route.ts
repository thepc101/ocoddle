import { NextResponse } from "next/server";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { buildRenderDoc } from "@/lib/sandbox/template";

export const runtime = "nodejs";
export const maxDuration = 30;

const VIEWPORT = { width: 420, height: 720 };

const bodySchema = z.object({
  files: z.object({
    html: z.string().max(LIMITS.MAX_FILE_CHARS),
    css: z.string().max(LIMITS.MAX_FILE_CHARS),
    js: z.string().max(LIMITS.MAX_FILE_CHARS),
  }),
});

export async function POST(req: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const doc = buildRenderDoc(body.files);

  // 1) Remote screenshot service (recommended for production / Vercel).
  //    Expected to accept { html, width, height } and return { dataUrl }.
  const serviceUrl = process.env.SCREENSHOT_SERVICE_URL;
  if (serviceUrl) {
    try {
      const res = await fetch(serviceUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.SCREENSHOT_SERVICE_TOKEN
            ? { Authorization: `Bearer ${process.env.SCREENSHOT_SERVICE_TOKEN}` }
            : {}),
        },
        body: JSON.stringify({ html: doc, ...VIEWPORT }),
      });
      if (res.ok) {
        const data = (await res.json()) as { dataUrl?: string };
        if (data.dataUrl) return NextResponse.json({ dataUrl: data.dataUrl });
      }
      console.error("screenshot: remote service returned", res.status);
    } catch (err) {
      console.error("screenshot: remote service failed:", err);
    }
  }

  // 2) Local Playwright (optional dependency). Enable with:
  //      npm i -D playwright && npx playwright install chromium
  const playwright = loadPlaywright();
  if (playwright) {
    try {
      const dataUrl = await renderWithPlaywright(playwright, doc);
      return NextResponse.json({ dataUrl });
    } catch (err) {
      console.error("screenshot: playwright failed:", err);
    }
  }

  // 3) No backend available — judge will fall back to code + live render.
  return NextResponse.json({
    dataUrl: null,
    reason: "No screenshot backend configured (set SCREENSHOT_SERVICE_URL or install playwright).",
  });
}

// Avoid static bundling of an optional dep: resolve the name at runtime so the
// build doesn't fail when playwright isn't installed.
function loadPlaywright(): { chromium: PlaywrightChromium } | null {
  try {
    // Grab the real Node CommonJS require at runtime, bypassing the bundler's
    // module shim (eval arg is a constant — no user input). The dependency name
    // is split so the bundler can't statically include this optional package.
    // playwright is also listed in serverExternalPackages (see next.config.ts).
    // eslint-disable-next-line no-eval
    const nodeRequire = eval("require") as NodeRequire;
    const name = ["play", "wright"].join("");
    return nodeRequire(name);
  } catch {
    // Optional dependency not installed — fall through to the graceful null path.
    return null;
  }
}

interface PlaywrightChromium {
  launch(opts?: { args?: string[] }): Promise<{
    newPage(opts?: { viewport?: { width: number; height: number } }): Promise<{
      route(url: string, handler: (route: { request(): { resourceType(): string }; abort(): void; fulfill(o: { body: string; contentType: string }): void; continue(): void }) => void): Promise<void>;
      goto(url: string, opts?: { waitUntil?: string }): Promise<unknown>;
      setContent(html: string, opts?: { waitUntil?: string }): Promise<void>;
      waitForTimeout(ms: number): Promise<void>;
      screenshot(opts?: { type?: string }): Promise<Buffer>;
    }>;
    close(): Promise<void>;
  }>;
}

async function renderWithPlaywright(
  pw: { chromium: PlaywrightChromium },
  doc: string,
): Promise<string> {
  const browser = await pw.chromium.launch({ args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    // Defense in depth: block ALL network at the browser level, except the one
    // synthetic document we serve. Untrusted JS therefore cannot phone home.
    await page.route("**/*", (route) => {
      const type = route.request().resourceType();
      if (type === "document") {
        route.fulfill({ body: doc, contentType: "text/html" });
      } else {
        route.abort();
      }
    });
    await page.goto("http://ocoddle.invalid/render", { waitUntil: "load" });
    await page.waitForTimeout(700); // let entry animations settle
    const buf = await page.screenshot({ type: "png" });
    return `data:image/png;base64,${buf.toString("base64")}`;
  } finally {
    await browser.close();
  }
}
