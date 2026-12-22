"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { routes } from "@/data/profile";

const navRoutes = routes.filter((route) => route.href !== "/");

export function HudNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex">
        {navRoutes.map((route) => {
          const isCurrent = pathname === route.href;
          const isWithin = isCurrent || pathname.startsWith(`${route.href}/`);
          return (
            <li key={route.href}>
              <Link
                href={route.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`telemetry flex h-(--hud-top) items-center border-b px-3 ${
                  isWithin
                    ? "border-accent text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {route.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
