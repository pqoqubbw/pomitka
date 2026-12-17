"use client";

import { Drawer } from "@base-ui/react/drawer";
import { ScrollArea } from "@base-ui/react/scroll-area";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

import { MENU } from "./handles";
import { NavList } from "./nav-list";
import type { NavItem } from "./nav-list";
import { SearchTrigger } from "./search";

type Props = {
  items: readonly NavItem[];
};

const MenuButton = () => (
  <Drawer.Trigger className="menu-button" handle={MENU}>
    Menu
  </Drawer.Trigger>
);

const MenuDrawer = ({ items }: Props) => {
  const path = usePathname();
  const keepFocus = useRef(false);
  const toContent = useRef(false);
  const shown = useRef(path);

  const leave = useCallback(() => {
    keepFocus.current = true;
    toContent.current = true;
    MENU.close();
  }, []);

  const toSearch = useCallback(() => {
    keepFocus.current = true;
    MENU.close();
  }, []);

  useEffect(() => {
    if (shown.current === path) {
      return;
    }

    shown.current = path;

    if (MENU.isOpen) {
      leave();
    }

    if (toContent.current) {
      toContent.current = false;
      document.querySelector<HTMLElement>("#content")?.focus();
    }
  }, [leave, path]);

  return (
    <Drawer.Root
      handle={MENU}
      onOpenChange={(open) => {
        if (open) {
          keepFocus.current = false;
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="menu-backdrop" />
        <Drawer.Viewport className="menu-viewport">
          <ScrollArea.Root
            className="menu-scroll"
            style={{ position: undefined }}
          >
            <ScrollArea.Viewport className="menu-scroll-viewport">
              <ScrollArea.Content className="menu-scroll-content">
                <Drawer.Popup
                  className="menu-sheet"
                  finalFocus={() => !keepFocus.current}
                >
                  <div aria-hidden="true" className="menu-grabber" />
                  <Drawer.Title className="sr-only">Docs</Drawer.Title>
                  <Drawer.Close className="sr-only">Close</Drawer.Close>
                  <Drawer.Content className="menu-body">
                    <SearchTrigger onOpen={toSearch} returnTo=".menu-button" />
                    <NavList items={items} onNavigate={leave} />
                  </Drawer.Content>
                </Drawer.Popup>
              </ScrollArea.Content>
            </ScrollArea.Viewport>
          </ScrollArea.Root>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};

export { MenuButton, MenuDrawer };
