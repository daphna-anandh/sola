import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-5">
      <Link href="/" aria-label="SOLA home"><Logo /></Link>
      <nav className="flex gap-3 text-sm font-semibold whitespace-nowrap sm:gap-5 sm:text-base">
        <Link href="/dashboard" className="hover:underline">My trips</Link>
        <Link href="/features" className="hover:underline">Features</Link>
        <Link href="/themes" className="hover:underline">Themes</Link>
      </nav>
    </header>
  );
}
