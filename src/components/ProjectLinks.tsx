import type { System } from "@/data/systems";

/**
 * Where a project can be seen outside this site. A missing repository is shown
 * as private, since visitors look for it. A missing demo or model is left out.
 */
export function ProjectLinks({ system }: { system: System }) {
  const links = [
    { label: "Source code", href: system.repoUrl },
    { label: "Live demo", href: system.demoUrl },
    { label: "Hugging Face", href: system.hfUrl },
  ].flatMap(({ label, href }) => (href ? [{ label, href }] : []));

  return (
    <ul aria-label="Project links" className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
      {!system.repoUrl && (
        <li className="telemetry border border-hairline px-3 py-1.5 text-muted">
          <span className="sr-only">Source code: </span>
          {"Private // On request"}
        </li>
      )}
      {links.map((link) => (
        <li key={link.label}>
          <a href={link.href} className="text-link flex min-h-11 items-center">
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
