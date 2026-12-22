import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  certifications,
  CV_FILENAME,
  PHONE_IS_PUBLIC,
  profile,
  skillGroups,
  socialLinks,
} from "@/data/profile";
import { systems } from "@/data/systems";

export const metadata: Metadata = {
  title: "Dossier",
  description: `Education, skills, projects and certifications for ${profile.name}, ${profile.role}.`,
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 border-t border-hairline py-12 lg:grid-cols-[16rem_minmax(0,1fr)] print:py-5">
      <h2 className="text-2xl">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

export default function DossierPage() {
  return (
    <div className="page-gutter pt-16 md:pt-24">
      <h1 className="text-5xl md:text-7xl">{profile.name}</h1>
      <p className="mt-5 max-w-[40ch] text-xl leading-relaxed">
        {profile.role}. {profile.focus}.
      </p>
      <address className="mt-5 flex flex-wrap gap-x-8 gap-y-1 text-muted not-italic">
        <span>{profile.location}</span>
        <a href={`mailto:${profile.email}`} className="text-link break-all">
          {profile.email}
        </a>
        {PHONE_IS_PUBLIC && <span>{profile.phone}</span>}
        {socialLinks.map((link) => (
          <a key={link.href} href={link.href} className="text-link">
            {link.label}
          </a>
        ))}
      </address>
      <p className="mt-8 mb-16 print:mt-0 print:mb-6">
        <a
          href={profile.cvPath}
          download={CV_FILENAME}
          className="telemetry inline-flex min-h-11 items-center border border-hairline px-5 text-accent hover:border-accent print:hidden"
        >
          Export CV [PDF]
        </a>
      </p>

      <Section title="Education">
        <h3 className="text-xl tracking-[-0.02em]">{profile.education.degree}</h3>
        <p className="mt-1 text-ink/80">{profile.education.school}</p>
        <p className="mt-1 text-muted">Expected {profile.education.expected}</p>
      </Section>

      <Section title="Projects">
        <ul className="space-y-8">
          {systems.map((system) => (
            <li key={system.id} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-8">
                <h3 className="text-xl tracking-[-0.02em]">
                  <Link href={`/systems/${system.slug}`} className="hover:text-accent">
                    {system.name}
                  </Link>
                </h3>
                <p className="text-sm text-muted">{system.period}</p>
              </div>
              <p className="mt-2 max-w-[66ch] text-ink/80">{system.summary}</p>
              {system.metrics.length > 0 && (
                <p className="mt-2 max-w-[66ch]">
                  {system.metrics.map((metric) => `${metric.value} ${metric.label}`).join(", ")}
                </p>
              )}
              {system.repoUrl && (
                <p className="mt-2">
                  <a
                    href={system.repoUrl}
                    aria-label={`Source code for ${system.name}`}
                    className="text-link"
                  >
                    Source code
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Skills">
        <dl className="space-y-6">
          {skillGroups.map((group) => (
            <div key={group.name}>
              <dt className="font-semibold">{group.name}</dt>
              <dd className="mt-1 max-w-[66ch] text-ink/80">{group.skills.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Certifications">
        <ul className="space-y-5">
          {certifications.map((cert) => (
            <li key={cert.title} className="flex flex-wrap items-baseline justify-between gap-x-8">
              <div>
                <h3 className="font-sans text-base leading-normal font-semibold tracking-normal">
                  {cert.title}
                </h3>
                <p className="text-ink/80">
                  {cert.issuer}
                  {cert.url && (
                    <a
                      href={cert.url}
                      aria-label={`Certificate for ${cert.title}`}
                      className="text-link ml-4"
                    >
                      Certificate
                    </a>
                  )}
                </p>
              </div>
              <p className="text-sm text-muted">{cert.date}</p>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
