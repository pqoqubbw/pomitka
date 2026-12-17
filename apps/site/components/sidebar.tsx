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
  <aside aria-label="Sidebar" className="side">
    <Link aria-label="Pomitka" className="brand side-brand" href="/docs">
      <Logo />
    </Link>
    <SearchTrigger />
    <SideScroll items={items} />
    <script>{revealScript()}</script>
  </aside>
);

export { Sidebar };
