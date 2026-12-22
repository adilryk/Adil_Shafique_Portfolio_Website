import type { System } from "@/data/systems";

/**
 * Where a project can be seen outside this site. A missing repository or model
 * is shown as private, since visitors look for it. A missing demo is left out.
 */
export function ProjectLinks({ system }: { system: System }) {
  const links = [
    { label: "Source code", href: system.repoUrl },
    { label: "Live demo", href: system.demoUrl },
    { label: `${system.hfItem ?? "Model"} on Hugging Face`, href: system.hfUrl },
  ].flatMap(({ label, href }) => (href ? [{ label, href }] : []));

  const privateItems = [
    ...(system.repoUrl ? [] : ["Source code // Private, on request"]),
    ...(system.hfItem && !system.hfUrl ? [`${system.hfItem} // Private for now`] : []),
  ];

  return (
    <ul aria-label="Project links" className="mt-8 flex flex-wrap items-center gap-3">
      {links.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            data-scramble=""
            data-magnetic=""
            className="press telemetry flex min-h-11 items-center border border-white/35 bg-void px-4 hover:border-accent hover:text-accent"
          >
            {link.label}
          </a>
        </li>
      ))}
      {privateItems.map((item) => (
        <li
          key={item}
          className="telemetry flex min-h-11 items-center border border-hairline bg-void px-4 text-muted"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
