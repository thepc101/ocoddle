import { describe, expect, it } from "vitest";
import { buildRenderDoc, buildSandboxDoc } from "@/lib/sandbox/template";

const baseFiles = { html: "<h1>hi</h1>", css: "h1{color:red}", js: "console.log(1)" };

describe("buildSandboxDoc (interactive preview)", () => {
  const doc = buildSandboxDoc(baseFiles);

  it("embeds a strict CSP that blocks network access", () => {
    expect(doc).toContain("Content-Security-Policy");
    expect(doc).toContain("default-src 'none'");
    expect(doc).toContain("connect-src 'none'");
    expect(doc).toContain("object-src 'none'");
    expect(doc).toContain("base-uri 'none'");
    expect(doc).toContain("form-action 'none'");
  });

  it("allows ONLY inline scripts — no external or first-party script sources", () => {
    expect(doc).toContain("script-src 'unsafe-inline' 'unsafe-eval'");
    // No origin/URL should ever appear in script-src.
    expect(doc).not.toMatch(/script-src[^;]*https?:\/\//);
  });

  it("only allows images from data:/blob:, never external http", () => {
    expect(doc).toContain("img-src data: blob:");
    expect(doc).not.toMatch(/img-src[^;]*https?:\/\//);
  });

  it("injects the player's html/css/js", () => {
    expect(doc).toContain("<h1>hi</h1>");
    expect(doc).toContain("h1{color:red}");
    expect(doc).toContain("console.log(1)");
  });

  it("includes the console bridge for the editor", () => {
    expect(doc).toContain("__ocoddle");
    expect(doc).toContain("addEventListener");
  });

  it("wraps user JS in a try/catch so a throw can't break the bridge", () => {
    expect(doc).toContain("try {");
    expect(doc).toContain("catch (e)");
  });
});

describe("buildRenderDoc (server-side screenshot)", () => {
  const doc = buildRenderDoc(baseFiles);

  it("uses the same strict CSP", () => {
    expect(doc).toContain("default-src 'none'");
    expect(doc).toContain("connect-src 'none'");
  });

  it("injects the player's code", () => {
    expect(doc).toContain("<h1>hi</h1>");
    expect(doc).toContain("console.log(1)");
  });

  it("omits the console bridge (no host to talk to)", () => {
    expect(doc).not.toContain("__ocoddle");
  });
});
