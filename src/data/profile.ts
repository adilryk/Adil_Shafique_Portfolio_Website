/** A full URL. While it is null or empty, nothing on the site links to it. */
export type ExternalUrl = string | null;

export interface SkillGroup {
  readonly name: string;
  readonly skills: readonly string[];
}

export interface Certification {
  readonly title: string;
  readonly issuer: string;
  readonly date: string;
  readonly url: ExternalUrl;
}

export interface SiteRoute {
  readonly href: string;
  readonly label: string;
  readonly description: string;
}

/** Set to true to print the phone number on /comms and /dossier. */
export const PHONE_IS_PUBLIC: boolean = false;

export const profile = {
  name: "Adil Shafique",
  role: "Applied AI Engineer",
  focus: "Evaluated LLM Systems, Multi-Agent Workflows & Full-Stack AI",
  location: "Lahore, Pakistan",
  availability:
    "Open to Junior AI Engineer & Applied AI roles — Available immediately / graduating Jan 2027 (Lahore & Remote)",
  email: "adilshafiqryk007@gmail.com",
  phone: "0325-0336184",
  github: "https://github.com/adilryk" as ExternalUrl,
  linkedin: "https://www.linkedin.com/in/adil-shafique-" as ExternalUrl,
  huggingface: null as ExternalUrl,
  /** The file itself is public/Adil_Shafique_AI_Engineer.pdf. */
  cvPath: "/Adil_Shafique_AI_Engineer.pdf",
  education: {
    degree: "BS Artificial Intelligence",
    school: "COMSATS University Islamabad, Lahore Campus",
    expected: "Jan 2027",
  },
} as const;

/** The name a visitor's browser saves the CV under. */
export const CV_FILENAME = profile.cvPath.slice(1);

interface SocialLink {
  readonly label: string;
  readonly href: string;
}

const socialProfiles: readonly { label: string; href: ExternalUrl }[] = [
  { label: "GitHub", href: profile.github },
  { label: "LinkedIn", href: profile.linkedin },
  { label: "Hugging Face", href: profile.huggingface },
];

export const socialLinks: readonly SocialLink[] = socialProfiles.flatMap(({ label, href }) =>
  href ? [{ label, href }] : [],
);

export const skillGroups: readonly SkillGroup[] = [
  {
    name: "AI and ML",
    skills: [
      "LLMs",
      "AI Agents",
      "RAG (AI Search)",
      "Custom Model Fine-Tuning (QLoRA/PEFT/TRL)",
      "AI Testing & Evaluation",
      "Prompt & Context Engineering",
    ],
  },
  {
    name: "Software engineering",
    skills: [
      "Python",
      "TypeScript",
      "JavaScript",
      "SQL",
      "FastAPI",
      "React",
      "Next.js",
      "Django REST",
      "Flutter",
    ],
  },
  {
    name: "Infrastructure and deployment",
    skills: [
      "Docker",
      "Git",
      "PostgreSQL",
      "Redis/Channels",
      "Celery",
      "Firebase",
      "AWS",
      "OpenAI/Claude/Gemini APIs",
      "Automated Testing",
    ],
  },
];

export const certifications: readonly Certification[] = [
  {
    title: "Introduction to LangChain – Python",
    issuer: "LangChain Academy",
    date: "Dec 2026",
    url: "https://academy.langchain.com/certificates/usauyktvhv",
  },
  {
    title: "AI Engineer Core Track: LLM Engineering, RAG, QLoRA, Agents",
    issuer: "Udemy",
    date: "Oct 2026",
    url: "https://ude.my/UC-23dc188c-1793-4711-9d77-d49ec8bb45b3",
  },
  {
    title: "Generative AI for Everyone",
    issuer: "DeepLearning.AI",
    date: "Jul 2025",
    url: "https://coursera.org/verify/7264KAPEYWPQ",
  },
  {
    title: "AI For Everyone",
    issuer: "DeepLearning.AI",
    date: "Jul 2025",
    url: "https://coursera.org/verify/NY9121SX2SBG",
  },
];

export const routes: readonly SiteRoute[] = [
  { href: "/", label: "Home", description: "Start page" },
  { href: "/systems", label: "Projects", description: "Four projects and their results" },
  { href: "/pipeline", label: "My approach", description: "How I combine retrieval, agents and fine-tuning" },
  { href: "/dossier", label: "About", description: "Education, skills and certifications" },
  { href: "/comms", label: "Contact", description: "Email and terminal" },
];
