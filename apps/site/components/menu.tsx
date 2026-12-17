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
  <Drawer.Trigger
    className="order-3 ml-4 hidden h-8 items-center rounded-[8.25px] bg-control px-2.5 text-14 font-medium text-fg-body max-md:flex"
    handle={MENU}
    id="menu-button"
  >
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
        <Drawer.Backdrop className="fixed inset-0 bg-shade-16 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-(--snap) ease-(--layout) data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0">
          <ScrollArea.Root className="h-full" style={{ position: undefined }}>
            <ScrollArea.Viewport className="h-full overscroll-contain">
              <ScrollArea.Content className="flex min-h-full items-end pt-12">
                <Drawer.Popup
                  className="w-full [transform:translateY(var(--drawer-swipe-movement-y,0))] rounded-t-[16px] bg-panel px-4 pb-[calc(24px+env(safe-area-inset-bottom))] [box-shadow:0_0_0_1px_var(--color-shade-8),0_-12px_32px_-16px_var(--color-shade-16)] outline-0 transition-transform duration-(--snap) ease-(--layout) data-ending-style:[transform:translateY(calc(max(100dvh,100%)+2px))] data-starting-style:[transform:translateY(calc(max(100dvh,100%)+2px))] motion-reduce:transition-none"
                  finalFocus={() => !keepFocus.current}
                >
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-2 mb-5 h-1 w-9 rounded-[2px] bg-border-strong"
                  />
                  <Drawer.Title className="sr-only">Docs</Drawer.Title>
                  <Drawer.Close className="sr-only">Close</Drawer.Close>
                  <Drawer.Content className="flex flex-col gap-6">
                    <SearchTrigger
                      keys={false}
                      onOpen={toSearch}
                      returnTo="#menu-button"
                    />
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
