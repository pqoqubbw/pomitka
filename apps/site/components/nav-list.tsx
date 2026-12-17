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
    <nav aria-label="Docs" className="flex flex-col gap-6">
      {groupsOf(items).map(([group, links]) => (
        <div key={group}>
          <p className="flex h-7 items-center gap-2.5 text-13 font-semibold text-fg after:h-px after:flex-1 after:bg-border">
            {group}
          </p>
          <ul>
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  aria-current={item.href === path ? "page" : undefined}
                  className={`flex min-h-7 items-center py-1 text-fg-muted no-underline transition-colors hover:text-fg aria-[current=page]:text-fg ${item.mono ? "font-mono text-13 font-regular tracking-14" : "text-14 font-book"}`}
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
