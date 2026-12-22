import type { Metadata } from "next";
import { CopyButton } from "@/components/CopyButton";
import { TerminalDisclosure } from "@/components/hud/TerminalDisclosure";
import { PHONE_IS_PUBLIC, profile, socialLinks } from "@/data/profile";

export const metadata: Metadata = {
  title: "Contact",
  description: `Email ${profile.name}, or explore the work from a terminal.`,
};

const actionClass =
  "press flex min-h-12 items-center justify-center border border-white/35 bg-void px-5 font-semibold hover:border-accent";

export default function CommsPage() {
  return (
    <div className="over-field page-gutter grid grid-cols-1 gap-x-16 gap-y-10 pt-10 md:gap-y-14 md:pt-24 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <h1 className="max-w-[12ch] text-5xl md:text-7xl">Tell me what you’re building</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-ink/80">{profile.availability}</p>
        <address className="mt-8 not-italic">
          <a
            href={`mailto:${profile.email}`}
            className="text-link tap-target font-display text-[clamp(1.125rem,4.6vw,1.75rem)] tracking-[-0.02em] break-all"
          >
            {profile.email}
          </a>
          {PHONE_IS_PUBLIC && (
            <p className="mt-2">
              <a href={`tel:${profile.phone.replace(/\D/g, "")}`} className="text-link tap-target">
                {profile.phone}
              </a>
            </p>
          )}
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <li>
              <a
                href={`mailto:${profile.email}`}
                data-magnetic=""
                className="press flex min-h-12 items-center justify-center bg-accent px-5 font-semibold text-void hover:bg-ink"
              >
                Send an email
              </a>
            </li>
            <li>
              <CopyButton text={profile.email} className={`${actionClass} w-full`} />
            </li>
            {socialLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} data-magnetic="" className={actionClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-muted">{profile.location}</p>
        </address>
      </div>
      {/* Side by side, the panel starts level with the capitals of the heading. */}
      <div className="xl:mt-2.5">
        <TerminalDisclosure />
      </div>
    </div>
  );
}
