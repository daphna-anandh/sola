import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-[2rem] border border-white/90 bg-white/70 px-4 py-3 shadow-[0_8px_30px_rgba(101,76,71,0.07)] backdrop-blur-md sm:px-6">
        <Link href="/" aria-label="SOLA home" className="flex items-center gap-2">
          <Logo />
          <span className="hidden font-serif text-xs italic text-[#9a6b63] sm:inline">your little travel journal</span>
        </Link>
        <nav aria-label="Main navigation" className="flex w-full flex-wrap items-center justify-between gap-1 text-xs font-semibold sm:w-auto sm:justify-end sm:gap-2 sm:text-sm">
          <Link href="/dashboard" className="rounded-full px-2.5 py-2 transition hover:bg-[#f5e5e3] sm:px-3">My trips</Link>
          <Link href="/features" className="rounded-full px-2.5 py-2 transition hover:bg-[#f5e5e3] sm:px-3">Features</Link>
          <Link href="/themes" className="rounded-full px-2.5 py-2 transition hover:bg-[#f5e5e3] sm:px-3">Themes</Link>
          <Link href="/login" className="rounded-full px-2.5 py-2 transition hover:bg-[#f5e5e3] sm:px-3">Log in</Link>
          <Link href="/signup" className="rounded-full bg-[#f2d5d8] px-3 py-2 text-[#70484d] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#edc4ca] sm:px-4">Sign up</Link>
        </nav>
      </div>
    </header>
  );
}
