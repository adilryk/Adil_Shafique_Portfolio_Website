import Link from "next/link";
import { profile, routes, socialLinks } from "@/data/profile";

export function SiteFooter() {
  return (
    <footer className="page-gutter mt-28 border-t border-hairline bg-void py-12 print:hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-x-16 gap-y-8">
        <div>
          <p className="font-display text-lg font-medium tracking-[-0.02em]">{profile.name}</p>
          <p className="mt-1 text-sm text-muted">{profile.location}</p>
          <p className="mt-3">
            <a href={`mailto:${profile.email}`} className="text-link tap-target break-all">
              {profile.email}
            </a>
          </p>
        </div>
        {/* The links are 44px tall for touch. Pulled up, their text meets the name's baseline. */}
        <nav aria-label="Footer" className="md:-mt-3">
          <ul className="flex flex-wrap gap-x-4 text-sm md:gap-x-6 md:text-base">
            {routes.map((route) => (
              <li key={route.href}>
                <Link href={route.href} className="flex min-h-11 items-center text-muted hover:text-ink">
                  {route.label}
                </Link>
              </li>
            ))}
            {socialLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="flex min-h-11 items-center text-muted hover:text-ink">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
