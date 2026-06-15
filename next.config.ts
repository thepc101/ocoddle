import type { NextConfig } from "next";

// Security headers applied to every app route. Note: the untrusted-code sandbox
// gets its OWN, far stricter CSP injected into the iframe srcdoc (see
// lib/sandbox/template.ts). These headers protect the *host* app shell.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // playwright is an OPTIONAL server-side dependency for screenshots; never
  // bundle it (it may not be installed, and it ships native binaries).
  serverExternalPackages: ["playwright"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
