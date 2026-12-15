import Link from "next/link";
import { Suspense } from "react";
import { HeaderNav } from "./HeaderNav";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-5">
      <Link href="/" aria-label="SOLA home"><Logo /></Link>
      <nav className="flex items-center gap-x-4 text-sm font-semibold whitespace-nowrap sm:text-base">
        <Suspense fallback={null}><HeaderNav /></Suspense>
      </nav>
    </header>
  );
}
