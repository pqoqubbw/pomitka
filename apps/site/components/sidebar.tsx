import Link from "next/link";

import type { Doc } from "../lib/docs/pages";
import { SEARCH } from "./glyphs";
import { Search } from "./search";

type Props = {
  current: string;
  docs: readonly Doc[];
};

const searchIcon = (
  <svg
    aria-hidden="true"
    className="search-icon"
    height="14"
    viewBox="0 0 20 20"
    width="14"
  >
    <path
      d={SEARCH}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
  </svg>
);

const groupsOf = (docs: readonly Doc[]): [string, Doc[]][] => {
  const groups = new Map<string, Doc[]>();

  for (const doc of docs) {
    groups.set(doc.group, [...(groups.get(doc.group) ?? []), doc]);
  }

  return [...groups];
};

const Sidebar = ({ current, docs }: Props) => (
  <div className="side" id="sidebar" popover="auto">
    <Search icon={searchIcon} />
    <nav aria-label="Docs" className="side-nav">
      {groupsOf(docs).map(([group, items]) => (
        <div className="side-group" key={group}>
          <p className="side-label">{group}</p>
          <ul className="side-list">
            {items.map((doc) => (
              <li key={doc.slug}>
                <Link
                  aria-current={doc.slug === current ? "page" : undefined}
                  className={doc.mono ? "side-link mono" : "side-link"}
                  href={doc.href}
                >
                  {doc.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  </div>
);

export { Sidebar };
