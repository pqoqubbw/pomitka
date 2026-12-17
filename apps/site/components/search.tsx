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
  onOpen?: () => void;
  returnTo?: string;
};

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

const SearchTrigger = ({ onOpen, returnTo }: TriggerProps) => (
  <Dialog.Trigger
    aria-keyshortcuts="Meta+K Control+K"
    className="search-field"
    handle={SEARCH}
    onClick={() => {
      RETURN.to = returnTo ?? null;
      onOpen?.();
    }}
    onFocus={warm}
    onPointerEnter={warm}
  >
    <span className="search-label">
      <SearchIcon />
      Search
    </span>
    <span aria-hidden="true" className="search-keys">
      <kbd className="key-mac">⌘</kbd>
      <kbd className="key-other">Ctrl</kbd>
      <kbd>K</kbd>
    </span>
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
        <Dialog.Backdrop className="search-backdrop" />
        <Dialog.Popup className="search-dialog" finalFocus={returnFocus}>
          <Dialog.Title className="sr-only">Search docs</Dialog.Title>
          <SearchPanel />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export { SearchDialog, SearchTrigger };
