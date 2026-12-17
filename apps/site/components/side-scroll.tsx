"use client";

import { ScrollArea } from "@base-ui/react/scroll-area";
import { useEffect, useRef } from "react";

import { NavList } from "./nav-list";
import type { NavItem } from "./nav-list";
import { Scrollbar } from "./scrollbar";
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
    <ScrollArea.Root className="-mt-(--side-fade) -mr-3.5 -ml-1 flex min-h-0 flex-col [--side-fade:28px]">
      <ScrollArea.Viewport
        className="min-h-0 flex-[0_1_auto] overscroll-contain side-fade"
        id="side-viewport"
        ref={viewport}
      >
        <ScrollArea.Content className="pt-(--side-fade) pr-3.5 pb-6 pl-1">
          <NavList items={items} />
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <Scrollbar />
    </ScrollArea.Root>
  );
};

export { SideScroll };
