import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 text-sm text-white/40">
        <span className="font-semibold text-white/60">Codemogger</span>
        <Link href="/terms" className="hover:text-white">
          Terms
        </Link>
        <Link href="/privacy" className="hover:text-white">
          Privacy
        </Link>
        <span className="ml-auto text-xs">No trackers. No analytics. We don&apos;t sell your data. ✌️</span>
      </div>
    </footer>
  );
}
