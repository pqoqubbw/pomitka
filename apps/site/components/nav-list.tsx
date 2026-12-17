"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  group: string;
  href: string;
  label: string;
  mono: boolean;
};

type Props = {
  items: readonly NavItem[];
  onNavigate?: () => void;
};

const groupsOf = (items: readonly NavItem[]): [string, NavItem[]][] => {
  const groups = new Map<string, NavItem[]>();

  for (const item of items) {
    groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  }

  return [...groups];
};

const NavList = ({ items, onNavigate }: Props) => {
  const path = usePathname();

  return (
    <nav aria-label="Docs" className="side-nav">
      {groupsOf(items).map(([group, links]) => (
        <div className="side-group" key={group}>
          <p className="side-label">{group}</p>
          <ul className="side-list">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  aria-current={item.href === path ? "page" : undefined}
                  className={item.mono ? "side-link mono" : "side-link"}
                  href={item.href}
                  onClick={() => {
                    onNavigate?.();
                  }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
};

export type { NavItem };
export { NavList };
