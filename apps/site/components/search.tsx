"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useEffect } from "react";

import { SEARCH } from "./handles";
import { SearchIcon } from "./search-icon";
import { loadIndex } from "./search-index";
import { SearchPanel } from "./search-panel";

const WARM_AFTER = 1000;

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(?:INPUT|TEXTAREA|SELECT)$/u.test(target.tagName));

type TriggerProps = {
  keys?: boolean;
  onOpen?: () => void;
  returnTo?: string;
};

type KeyProps = {
  children: string;
  platform?: "mac" | "other";
};

const Key = ({ children, platform }: KeyProps) => (
  <kbd
    className={`flex h-5 min-w-5 items-center justify-center rounded-[2.25px] px-1 font-sans text-12 leading-5 font-medium tracking-0 text-fg-muted [box-shadow:inset_0_0_0_1px_var(--color-border)] ${platform === "mac" ? "not-in-data-[platform=mac]:hidden" : ""} ${platform === "other" ? "in-data-[platform=mac]:hidden" : ""}`}
  >
    {children}
  </kbd>
);

const RETURN = { to: null as string | null };

const warm = () => {
  loadIndex().catch(() => null);
};

const returnFocus = (): HTMLElement | true => {
  const selector = RETURN.to;

  RETURN.to = null;

  return (
    (selector === null
      ? null
      : document.querySelector<HTMLElement>(selector)) ?? true
  );
};

const SearchTrigger = ({ keys = true, onOpen, returnTo }: TriggerProps) => (
  <Dialog.Trigger
    aria-keyshortcuts="Meta+K Control+K"
    className="flex h-8 w-full flex-none items-center justify-between rounded-[8.25px] bg-control pr-1.5 pl-2.5 text-14 text-fg-muted transition-colors hover:bg-control-hover"
    handle={SEARCH}
    onClick={() => {
      RETURN.to = returnTo ?? null;
      onOpen?.();
    }}
    onFocus={warm}
    onPointerEnter={warm}
  >
    <span className="flex items-center gap-2">
      <SearchIcon />
      Search
    </span>
    {keys ? (
      <span
        aria-hidden="true"
        className="flex gap-0.5 [@media(hover:none)_and_(pointer:coarse)]:hidden"
      >
        <Key platform="mac">⌘</Key>
        <Key platform="other">Ctrl</Key>
        <Key>K</Key>
      </span>
    ) : null}
  </Dialog.Trigger>
);

const SearchDialog = () => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.isTrusted || event.defaultPrevented) {
        return;
      }

      const shortcut =
        event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
      const slash =
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !typing(event.target) &&
        !SEARCH.isOpen;

      if (!shortcut && !slash) {
        return;
      }

      event.preventDefault();
      warm();
      RETURN.to = null;

      if (SEARCH.isOpen) {
        SEARCH.close();
      } else {
        SEARCH.open(null);
      }
    };

    const idle = window.setTimeout(warm, WARM_AFTER);

    window.addEventListener("keydown", onKey, { capture: true });

    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);

  return (
    <Dialog.Root handle={SEARCH}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-shade-16" />
        <Dialog.Popup
          className="fixed top-[12dvh] left-1/2 flex max-h-[min(480px,calc(100dvh-24dvh))] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 flex-col overflow-hidden rounded-(--search-radius) bg-panel text-fg [box-shadow:0_0_0_1px_var(--color-shade-8),0_24px_24px_-12px_var(--color-shade-16),0_12px_12px_-6px_var(--color-shade-10),0_4px_4px_-2px_var(--color-shade-8)] [--search-pad:6px] [--search-radius:11px] [--search-row:36px]"
          finalFocus={returnFocus}
        >
          <Dialog.Title className="sr-only">Search docs</Dialog.Title>
          <SearchPanel />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export { SearchDialog, SearchTrigger };
