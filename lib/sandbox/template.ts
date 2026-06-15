import type { SubmissionFiles } from "@/lib/types";

// =============================================================================
// SANDBOX DOCUMENT BUILDERS
// =============================================================================
// Untrusted player/opponent code runs inside an <iframe sandbox="allow-scripts">
// WITHOUT allow-same-origin (see components/Sandbox.tsx). That forces the
// document into an opaque ("null") origin, so the code CANNOT:
//   - read the parent's cookies / localStorage / sessionStorage (Supabase session)
//   - access window.parent.* (cross-origin access throws)
//   - persist anything to our origin's storage
//
// On top of that isolation a strict CSP makes the "frontend only — no external
// APIs / network" rule *technically enforced*:
//   - default-src 'none'  -> nothing loads unless explicitly allowed
//   - connect-src 'none'  -> fetch / XHR / WebSocket / EventSource / beacon blocked
//   - img/media-src data: blob: -> generated assets ok; external (tracker) images blocked
//   - script-src 'unsafe-inline' 'unsafe-eval' ONLY -> the player's own inline code
//     runs, but NO first-party or remote script can be loaded into the frame.
//
// Screenshots for the AI judge are produced server-side (see /api/screenshot),
// because the browser deliberately forbids reading pixels of untrusted DOM from
// an opaque-origin frame — the very property that keeps the sandbox safe.
// =============================================================================

const BASE_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data:",
  "connect-src 'none'",
  "frame-src 'none'",
  "child-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** Wrap player JS so a throw doesn't break sibling scripts; mirror errors out. */
function wrapUserJs(js: string): string {
  return `try {\n${js}\n} catch (e) {\n  try { console.error(e && e.message ? e.message : e); } catch (_) {}\n}`;
}

// Forwards console output + runtime errors to the host (for the editor console).
// Installed BEFORE the player's code so early errors are still captured.
const CONSOLE_BRIDGE = `
(function () {
  var P = window.parent;
  function post(m) { try { P.postMessage(Object.assign({ __ocoddle: true }, m), "*"); } catch (e) {} }
  window.addEventListener("error", function (e) {
    post({ type: "console", level: "error", args: [String(e.message || (e.error && e.error.message) || "Script error")] });
  });
  window.addEventListener("unhandledrejection", function (e) {
    post({ type: "console", level: "error", args: ["Unhandled rejection: " + String((e && e.reason) || "")] });
  });
  ["log", "warn", "error", "info"].forEach(function (level) {
    var orig = console[level] ? console[level].bind(console) : function () {};
    console[level] = function () {
      var args = Array.prototype.slice.call(arguments).map(function (a) {
        try { return typeof a === "object" ? JSON.stringify(a) : String(a); } catch (e) { return String(a); }
      });
      post({ type: "console", level: level, args: args });
      orig.apply(null, arguments);
    };
  });
})();`;

/**
 * Build the interactive preview document (for iframe srcdoc). Includes the
 * console bridge so the editor can surface runtime errors.
 */
export function buildSandboxDoc(files: SubmissionFiles): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${BASE_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;min-height:100%;}</style>
<style>
${files.css}
</style>
</head>
<body>
${files.html}
<script>${CONSOLE_BRIDGE}<\/script>
<script>${wrapUserJs(files.js)}<\/script>
</body>
</html>`;
}

/**
 * Build a self-contained render document for the server-side screenshot service.
 * No console bridge (no host to talk to); same strict CSP so headless rendering
 * also can't touch the network. The screenshot service additionally blocks all
 * requests at the browser level as defense in depth.
 */
export function buildRenderDoc(files: SubmissionFiles): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${BASE_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;min-height:100%;}</style>
<style>
${files.css}
</style>
</head>
<body>
${files.html}
<script>${wrapUserJs(files.js)}<\/script>
</body>
</html>`;
}
