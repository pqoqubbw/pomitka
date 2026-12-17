import type { ReactNode } from "react";

import { Header } from "../../components/header";
import { MenuDrawer } from "../../components/menu";
import type { NavItem } from "../../components/nav-list";
import { SearchDialog } from "../../components/search";
import { Sidebar } from "../../components/sidebar";
import { allDocs } from "../../lib/docs/pages";

type Props = {
  children: ReactNode;
};

const navOf = async (): Promise<NavItem[]> => {
  const docs = await allDocs();

  return docs.map((doc) => ({
    group: doc.group,
    href: doc.href,
    label: doc.label,
    mono: doc.mono,
  }));
};

const DocsLayout = async ({ children }: Props) => {
  const items = await navOf();

  return (
    <div className="relative mx-auto grid max-w-[calc(var(--frame)+var(--gutter)*2)] grid-cols-[232px_minmax(0,640px)_184px] grid-rows-[64px_auto] items-start justify-between gap-x-8 px-(--gutter) [grid-template-areas:'side_top_top'_'side_main_rail'] max-lg:grid-cols-[232px_minmax(0,640px)] max-lg:justify-start max-lg:gap-x-12 max-lg:[grid-template-areas:'side_top'_'side_main'] max-md:grid-cols-[minmax(0,1fr)] max-md:[grid-template-areas:'top'_'main']">
      <a
        className="absolute top-4 left-(--gutter) z-1 -translate-y-[200%] rounded-[8.25px] bg-bg px-2.5 py-1.5 text-14 tracking-15 text-fg no-underline focus-visible:translate-y-0"
        href="#content"
      >
        Skip to content
      </a>
      <Header />
      <Sidebar items={items} />
      {children}
      <MenuDrawer items={items} />
      <SearchDialog />
    </div>
  );
};

export default DocsLayout;
