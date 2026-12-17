import Link from "next/link";

import { Logo } from "./logo";
import type { NavItem } from "./nav-list";
import { SearchTrigger } from "./search";
import { revealScript } from "./side-key";
import { SideScroll } from "./side-scroll";

type Props = {
  items: readonly NavItem[];
};

const Sidebar = ({ items }: Props) => (
  <aside
    aria-label="Sidebar"
    className="sticky top-0 flex max-h-dvh min-h-0 flex-col gap-7 [grid-area:side] max-md:hidden"
  >
    <Link
      aria-label="Pomitka"
      className="-mb-5 flex h-16 w-58 flex-none items-center text-brand no-underline"
      href="/docs"
    >
      <Logo />
    </Link>
    <SearchTrigger />
    <SideScroll items={items} />
    <script>{revealScript()}</script>
  </aside>
);

export { Sidebar };
