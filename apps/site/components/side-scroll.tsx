"use client";

import { ScrollArea } from "@base-ui/react/scroll-area";
import { useEffect, useRef } from "react";

import { NavList } from "./nav-list";
import type { NavItem } from "./nav-list";
import { SIDE_KEY } from "./side-key";

type Props = {
  items: readonly NavItem[];
};

const SideScroll = ({ items }: Props) => {
  const viewport = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const save = () => {
      const top = String(viewport.current?.scrollTop ?? 0);

      try {
        sessionStorage.setItem(SIDE_KEY, top);
      } catch (error) {
        if (!(error instanceof DOMException)) {
          throw error;
        }
      }
    };

    window.addEventListener("pagehide", save);

    return () => {
      window.removeEventListener("pagehide", save);
    };
  }, []);

  return (
    <ScrollArea.Root className="side-scroll">
      <ScrollArea.Viewport className="side-viewport" ref={viewport}>
        <ScrollArea.Content className="side-content">
          <NavList items={items} />
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar className="scrollbar">
        <ScrollArea.Thumb className="scrollbar-thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
};

export { SideScroll };
