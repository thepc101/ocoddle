import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Codemogger — Competitive Vibecoding Battles",
  description:
    "Two players. One prompt. Two minutes. Build the coolest frontend you can and let the AI judge decide who codemogged who.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Nav />
          <main className="mx-auto w-full max-w-6xl px-4 pb-16">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
