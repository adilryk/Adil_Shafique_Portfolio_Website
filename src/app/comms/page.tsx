import type { Metadata } from "next";
import { TerminalModule } from "@/components/hud/TerminalModule";
import { PHONE_IS_PUBLIC, profile, socialLinks } from "@/data/profile";

export const metadata: Metadata = {
  title: "Contact",
  description: `Email ${profile.name}, or explore the work from a terminal.`,
};

export default function CommsPage() {
  return (
    <div className="page-gutter grid grid-cols-1 gap-x-16 gap-y-14 pt-16 md:pt-24 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <h1 className="max-w-[12ch] text-5xl md:text-7xl">Tell me what you’re building</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-ink/80">
          Email reaches me directly. If you’d rather look around first, the terminal answers
          questions about my projects, results and skills.
        </p>
        <address className="mt-10 not-italic">
          <a
            href={`mailto:${profile.email}`}
            className="text-link font-display text-[clamp(1.125rem,4.6vw,1.75rem)] tracking-[-0.02em] break-all"
          >
            {profile.email}
          </a>
          {PHONE_IS_PUBLIC && (
            <p className="mt-4">
              <a href={`tel:${profile.phone.replace(/\D/g, "")}`} className="text-link">
                {profile.phone}
              </a>
            </p>
          )}
          <p className="mt-4 text-muted">{profile.location}</p>
          {socialLinks.length > 0 && (
            <ul className="mt-4 flex gap-6">
              {socialLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-link">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </address>
      </div>
      {/* Side by side, the panel starts level with the capitals of the heading. */}
      <div className="xl:mt-2.5">
        <TerminalModule />
      </div>
    </div>
  );
}
