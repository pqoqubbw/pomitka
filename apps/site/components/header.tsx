import { readFileSync } from "node:fs";
import path from "node:path";

import Link from "next/link";
import type { ReactNode } from "react";

import { ROOT } from "../lib/docs/source";
import { CHROME, GITHUB } from "./glyphs";
import { Logo } from "./logo";
import { MenuButton } from "./menu";

const STORE =
  "https://chromewebstore.google.com/detail/pomitka/diijjajdmmfpjlhfnfifgaieinaefpcp";

const REPO = "https://github.com/pqoqubbw/pomitka";

type LinkProps = {
  children: ReactNode;
  href: string;
  wide?: boolean;
};

const TopLink = ({ children, href, wide = false }: LinkProps) => (
  <a
    className={`flex h-8 items-center gap-1.5 text-14 font-medium text-fg-body no-underline hover:text-fg ${wide ? "max-md:hidden" : ""}`}
    href={href}
    rel="noreferrer"
    target="_blank"
  >
    {children}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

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
  <header className="flex h-16 items-center [grid-area:top] max-md:sticky max-md:top-0 max-md:z-2 max-md:-mx-(--gutter) max-md:top-edge max-md:bg-bg max-md:px-(--gutter)">
    <Link
      aria-label="Pomitka"
      className="flex h-6 w-58 items-center text-brand no-underline max-md:w-auto md:hidden"
      href="/docs"
    >
      <Logo />
    </Link>
    <MenuButton />
    <nav
      aria-label="Elsewhere"
      className="ml-auto flex items-center gap-6 max-md:gap-4"
    >
      <TopLink href={STORE} wide>
        <svg
          aria-hidden="true"
          className="flex-none"
          height="14"
          viewBox="0 0 16 16"
          width="14"
        >
          <path d={CHROME} fill="currentColor" />
        </svg>
        Chrome extension
      </TopLink>
      <TopLink href={REPO}>
        <svg
          aria-hidden="true"
          className="flex-none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path d={GITHUB} fill="currentColor" />
        </svg>
        <span className="flex items-baseline gap-2">
          GitHub
          <span className="font-mono text-code font-book text-fg-muted [@media(width<=360px)]:hidden">
            v{versionOf()}
          </span>
        </span>
      </TopLink>
    </nav>
  </header>
);

export { Header, REPO };
