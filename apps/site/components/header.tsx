import { readFileSync } from "node:fs";
import path from "node:path";

import Link from "next/link";

import { ROOT } from "../lib/docs/source";
import { CHROME, GITHUB } from "./glyphs";
import { Logo } from "./logo";

const STORE =
  "https://chromewebstore.google.com/detail/pomitka/diijjajdmmfpjlhfnfifgaieinaefpcp";

const REPO = "https://github.com/pqoqubbw/pomitka";

const versionOf = (): string => {
  const manifest: unknown = JSON.parse(
    readFileSync(
      path.join(ROOT, "packages", "pomitka", "package.json"),
      "utf-8"
    )
  );

  return typeof manifest === "object" &&
    manifest !== null &&
    "version" in manifest &&
    typeof manifest.version === "string"
    ? manifest.version
    : "";
};

const Header = () => (
  <header className="top">
    <Link aria-label="Pomitka" className="brand" href="/docs">
      <Logo />
    </Link>
    <button className="menu-button" popoverTarget="sidebar" type="button">
      Menu
    </button>
    <nav aria-label="Elsewhere" className="top-links">
      <a className="top-link" href={STORE} rel="noreferrer" target="_blank">
        <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
          <path d={CHROME} fill="currentColor" />
        </svg>
        Chrome extension
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <a className="top-link" href={REPO} rel="noreferrer" target="_blank">
        <svg aria-hidden="true" height="16" viewBox="0 0 24 24" width="16">
          <path d={GITHUB} fill="currentColor" />
        </svg>
        <span className="top-github">
          GitHub
          <span className="top-version">v{versionOf()}</span>
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </nav>
  </header>
);

export { Header, REPO };
