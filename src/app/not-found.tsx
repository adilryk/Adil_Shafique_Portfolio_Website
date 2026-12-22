import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="over-field page-gutter pt-16 md:pt-24">
      <h1 className="max-w-[14ch] text-5xl md:text-7xl">This page doesn’t exist</h1>
      <p className="mt-6 max-w-[52ch] text-lg text-ink/80">
        The address may be mistyped. All four projects are listed on the projects page.
      </p>
      <Link href="/systems" className="text-link mt-6 inline-flex min-h-11 items-center">
        See the projects
      </Link>
    </div>
  );
}
