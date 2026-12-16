type NavItem = {
  label?: string;
  mono?: boolean;
  slug: string;
};

type NavGroup = {
  items: readonly NavItem[];
  label: string;
};

const NAV: readonly NavGroup[] = [
  {
    items: [
      { label: "Introduction", slug: "introduction" },
      { label: "Quick start", slug: "quick-start" },
      { label: "Chrome extension", slug: "chrome-extension" },
    ],
    label: "Get started",
  },
  {
    items: [
      { label: "Rings and cards", slug: "rings-and-cards" },
      { label: "The badge and settings", slug: "the-badge-and-settings" },
      { label: "Ignoring findings", slug: "ignoring-findings" },
    ],
    label: "On the page",
  },
  {
    items: [
      { label: "React and Next.js", slug: "react-and-next-js" },
      { label: "Vite", slug: "vite" },
      { label: "Script tag", slug: "script-tag" },
      { label: "Options", slug: "options" },
      { label: "Production builds", slug: "production-builds" },
    ],
    label: "Setup",
  },
  {
    items: [
      { label: "Check and verify", slug: "check-and-verify" },
      { label: "The tab you have open", slug: "the-tab-you-have-open" },
      { label: "Pages behind a sign-in", slug: "pages-behind-a-sign-in" },
      { label: "The right dev server", slug: "the-right-dev-server" },
      { label: "Coding agents", slug: "coding-agents" },
      { label: "Command reference", slug: "command-reference" },
    ],
    label: "Command line",
  },
  {
    items: [
      { label: "createPomitka()", mono: true, slug: "create-pomitka" },
      { label: "Findings", slug: "findings" },
      { label: "Ignoring from code", slug: "ignoring-from-code" },
    ],
    label: "JavaScript API",
  },
  {
    items: [
      { slug: "checks" },
      { label: "Data and security", slug: "data-and-security" },
      { label: "Changelog", slug: "changelog" },
    ],
    label: "More",
  },
];

const HOME = "introduction";

export type { NavGroup, NavItem };
export { HOME, NAV };
