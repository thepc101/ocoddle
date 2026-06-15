import type { Challenge, SubmissionFiles } from "@/lib/types";

// Offline AI-assist stand-in. When no GROQ_API_KEY is set, the "AI" gives the
// player a solid starter scaffold themed to the challenge so vibecoding still
// works without a model. It only scaffolds when the canvas is essentially empty;
// otherwise it leaves the player's work untouched (returns it unchanged).

function isEmpty(files: SubmissionFiles): boolean {
  return (files.html + files.css + files.js).replace(/\s/g, "").length < 12;
}

export function assistFallback(
  challenge: Challenge,
  files: SubmissionFiles,
  _instruction: string,
): SubmissionFiles {
  if (!isEmpty(files)) return files;

  const title = challenge.title;
  return {
    html: `<main class="app">
  <h1>${title}</h1>
  <p class="hint">Start vibecoding — edit HTML, CSS, and JS.</p>
  <button id="action">Do the thing</button>
  <div id="output"></div>
</main>`,
    css: `* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  font-family: system-ui, sans-serif; color: #f5f5fa;
  background: radial-gradient(circle at 30% 20%, #1e1b4b, #0a0a12 70%);
}
.app { text-align: center; padding: 32px; }
h1 { font-size: 32px; margin: 0 0 8px; }
.hint { opacity: .6; }
button {
  margin-top: 16px; padding: 12px 20px; border: 0; border-radius: 12px;
  font-weight: 700; cursor: pointer; color: #0a0a12;
  background: linear-gradient(135deg, #a78bfa, #f0abfc);
  transition: transform .12s ease;
}
button:active { transform: scale(.95); }
#output { margin-top: 16px; font-size: 24px; }`,
    js: `let n = 0;
document.getElementById('action').addEventListener('click', () => {
  n++;
  document.getElementById('output').textContent = '✨ '.repeat(n % 6 + 1);
});`,
  };
}
