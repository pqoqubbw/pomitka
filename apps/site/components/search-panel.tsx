"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { ScrollArea } from "@base-ui/react/scroll-area";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { SEARCH } from "./handles";
import { Scrollbar } from "./scrollbar";
import { SearchIcon } from "./search-icon";
import { loadIndex, matches } from "./search-index";
import type { Entry } from "./search-index";

const textOf = (entry: Entry): string => entry.t;

const composing = (event: KeyboardEvent): boolean =>
  event.nativeEvent.isComposing || event.key === "Process";

const close = () => {
  SEARCH.close();
};

const keepInView = (viewport: HTMLElement | null, index: number) => {
  const rows = viewport?.querySelectorAll<HTMLElement>('[role="option"]');
  const row = rows?.[index];
  const first = rows?.[0];

  if (
    viewport === null ||
    viewport === undefined ||
    row === undefined ||
    first === undefined
  ) {
    return;
  }

  const pad =
    first.getBoundingClientRect().top -
    viewport.getBoundingClientRect().top +
    viewport.scrollTop;
  const box = viewport.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  const top = rect.top - box.top - pad;
  const bottom = rect.bottom - box.bottom + pad;

  if (top < 0) {
    viewport.scrollTop += top;
  } else if (bottom > 0) {
    viewport.scrollTop += bottom;
  }
};

const statusOf = (query: string, count: number): string => {
  if (query.trim() === "") {
    return "";
  }

  if (count === 0) {
    return "No results";
  }

  return count === 1 ? "1 result" : `${count} results`;
};

const SearchPanel = () => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const highlighted = useRef<Entry | undefined>(undefined);
  const viewport = useRef<HTMLDivElement>(null);
  const results = useMemo(() => matches(entries, query), [entries, query]);
  const status = statusOf(query, results.length);

  useEffect(() => {
    loadIndex()
      .then(setEntries)
      .catch(() => null);

    input.current?.focus();
  }, []);

  const onKeyDownCapture = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") {
      return;
    }

    if (composing(event)) {
      event.stopPropagation();

      return;
    }

    const entry = highlighted.current;

    if (
      entry !== undefined &&
      (event.metaKey || event.ctrlKey || event.shiftKey)
    ) {
      event.preventDefault();
      event.stopPropagation();
      window.open(entry.h, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Autocomplete.Root
      autoHighlight="always"
      filter={null}
      inline
      itemToStringValue={textOf}
      items={results}
      keepHighlight
      onItemHighlighted={(entry: Entry | undefined, details) => {
        highlighted.current = entry;

        if (details.reason === "keyboard") {
          keepInView(viewport.current, details.index);
        }
      }}
      onOpenChange={(open, details) => {
        if (!open && details.reason === "escape-key") {
          close();
        }
      }}
      onValueChange={setQuery}
      open
      value={query}
    >
      <div className="flex h-12 flex-none items-center gap-2.5 px-4 text-fg-muted">
        <SearchIcon />
        <Autocomplete.Input
          aria-expanded={results.length > 0}
          aria-label="Search docs"
          className="h-full min-w-0 flex-1 bg-transparent p-0 text-15 leading-line-24 text-fg outline-none placeholder:text-fg-subtle max-md:text-16"
          onKeyDownCapture={onKeyDownCapture}
          placeholder="Search docs"
          ref={input}
          spellCheck={false}
        />
      </div>
      {results.length > 0 ? (
        <ScrollArea.Root className="flex min-h-0 flex-col border-t border-border">
          <ScrollArea.Viewport
            className="max-h-[calc(var(--search-row)*8.5+var(--search-pad))] min-h-0 flex-[0_1_auto] scroll-py-(--search-pad) overscroll-contain"
            ref={viewport}
          >
            <ScrollArea.Content>
              <Autocomplete.List
                aria-label="Results"
                className="p-(--search-pad) [contain:inline-size]"
              >
                {(entry: Entry) => (
                  <Autocomplete.Item
                    className="flex h-(--search-row) cursor-default items-center justify-between gap-4 rounded-[calc(var(--search-radius)-var(--search-pad))] px-2.5 text-14 no-underline data-highlighted:bg-selected"
                    key={entry.h + entry.t}
                    render={
                      <Link href={entry.h} onNavigate={close} tabIndex={-1} />
                    }
                    value={entry}
                  >
                    <span className="min-w-0 truncate font-book text-fg">
                      {entry.t}
                    </span>
                    <span className="max-w-[45%] flex-none truncate text-13 text-fg-muted">
                      {entry.p}
                    </span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </ScrollArea.Content>
          </ScrollArea.Viewport>
          <Scrollbar />
        </ScrollArea.Root>
      ) : null}
      <Autocomplete.Status
        className={
          results.length === 0 && status !== ""
            ? "flex h-[calc(var(--search-row)+var(--search-pad)*2)] items-center border-t border-border px-[calc(10px+var(--search-pad))] text-14 text-fg-muted"
            : "sr-only"
        }
      >
        {status}
      </Autocomplete.Status>
    </Autocomplete.Root>
  );
};

export { SearchPanel };
