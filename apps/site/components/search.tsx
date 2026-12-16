"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { KeyboardEvent, ReactNode } from "react";

type Entry = { h: string; p: string; t: string; x?: string };

type Props = {
  icon: ReactNode;
};

const LIMIT = 30;

let index: Promise<Entry[]> | null = null;

const isEntry = (value: unknown): value is Entry =>
  typeof value === "object" &&
  value !== null &&
  "h" in value &&
  "p" in value &&
  "t" in value &&
  typeof value.h === "string" &&
  typeof value.p === "string" &&
  typeof value.t === "string";

const entriesOf = (data: unknown): Entry[] =>
  Array.isArray(data) ? data.filter(isEntry) : [];

const loadIndex = async (): Promise<Entry[]> => {
  index ??= fetch("/search.json")
    .then(async (response) => entriesOf(await response.json()))
    .catch(() => {
      index = null;

      return [];
    });

  return await index;
};

const scoreOf = (entry: Entry, words: readonly string[]): number => {
  const title = entry.t.toLowerCase();
  const all = `${title} ${entry.p.toLowerCase()} ${(entry.x ?? "").toLowerCase()}`;

  if (!words.every((word) => all.includes(word))) {
    return 0;
  }

  const phrase = words.join(" ");
  let score = 1;

  if (title.startsWith(phrase)) {
    score += 8;
  } else if (title.includes(phrase)) {
    score += 4;
  }

  if (words.every((word) => title.includes(word))) {
    score += 2;
  }

  if (!entry.h.includes("#")) {
    score += 1;
  }

  return score;
};

const matches = (entries: readonly Entry[], query: string): Entry[] => {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);

  if (words.length === 0) {
    return [];
  }

  return entries
    .map((entry) => ({ entry, score: scoreOf(entry, words) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, LIMIT)
    .map((hit) => hit.entry);
};

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(?:INPUT|TEXTAREA|SELECT)$/u.test(target.tagName));

const ignore = (): void => undefined;

const still = (): (() => void) => ignore;

const onMac = (): boolean => /Mac|iPhone|iPad/u.test(navigator.platform);

const atServer = (): boolean => true;

const Search = ({ icon }: Props) => {
  const id = useId();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const mac = useSyncExternalStore(still, onMac, atServer);
  const results = useMemo(() => matches(entries, query), [entries, query]);

  const load = useCallback(() => {
    loadIndex()
      .then(setEntries)
      .catch(() => null);
  }, []);

  const open = useCallback(() => {
    load();

    const holder = dialog.current?.closest<HTMLElement>("[popover]");

    if (
      holder !== null &&
      holder !== undefined &&
      holder.parentElement?.checkVisibility() === true &&
      !holder.checkVisibility()
    ) {
      holder.showPopover();
    }

    if (dialog.current?.open !== true) {
      dialog.current?.showModal();
    }

    input.current?.select();
  }, [load]);

  const close = () => {
    dialog.current?.close();
  };

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!event.isTrusted) {
        return;
      }

      const shortcut =
        event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);

      if (shortcut || (event.key === "/" && !typing(event.target))) {
        event.preventDefault();
        open();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (entry: Entry | undefined) => {
    if (entry === undefined) {
      return;
    }

    close();
    router.push(entry.h);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();

      const step = event.key === "ArrowDown" ? 1 : -1;
      const size = Math.max(results.length, 1);

      setActive((current) => (current + step + size) % size);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active]);
    }
  };

  const listId = `${id}-list`;
  const optionId = (at: number) => `${id}-option-${at}`;
  const showList = results.length > 0;

  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        className="search-field"
        onClick={open}
        onFocus={load}
        type="button"
      >
        <span className="search-label">
          {icon}
          Search
        </span>
        <span aria-hidden="true" className="search-keys">
          <kbd>{mac ? "⌘" : "Ctrl"}</kbd>
          <kbd>K</kbd>
        </span>
      </button>
      <dialog
        aria-label="Search docs"
        className="search-dialog"
        onClick={(event) => {
          if (event.target === dialog.current) {
            close();
          }
        }}
        ref={dialog}
      >
        <div className="search-box">
          <div className="search-input-row">
            {icon}
            <input
              aria-activedescendant={showList ? optionId(active) : undefined}
              aria-autocomplete="list"
              aria-controls={listId}
              aria-expanded={showList}
              aria-label="Search docs"
              autoComplete="off"
              className="search-input"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search docs"
              ref={input}
              role="combobox"
              spellCheck={false}
              type="text"
              value={query}
            />
          </div>
          <ul
            aria-label="Results"
            className="search-results"
            hidden={!showList}
            id={listId}
            role="listbox"
          >
            {results.map((entry, at) => (
              <li
                aria-selected={at === active}
                className="search-result"
                id={optionId(at)}
                key={entry.h + entry.t}
                onClick={() => {
                  go(entry);
                }}
                onMouseMove={() => {
                  setActive(at);
                }}
                role="option"
              >
                <span className="search-title">{entry.t}</span>
                <span className="search-page">{entry.p}</span>
              </li>
            ))}
          </ul>
          {query.trim() !== "" && !showList ? (
            <output className="search-empty">No results</output>
          ) : null}
        </div>
      </dialog>
    </>
  );
};

export { Search };
