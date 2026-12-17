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
    <div className="frame">
      <a className="skip" href="#content">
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
