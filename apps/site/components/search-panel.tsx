"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { ScrollArea } from "@base-ui/react/scroll-area";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { SEARCH } from "./handles";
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
  const rows = viewport?.querySelectorAll<HTMLElement>(".search-result");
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
      <div className="search-input-row">
        <SearchIcon />
        <Autocomplete.Input
          aria-expanded={results.length > 0}
          aria-label="Search docs"
          className="search-input"
          onKeyDownCapture={onKeyDownCapture}
          placeholder="Search docs"
          ref={input}
          spellCheck={false}
        />
      </div>
      {results.length > 0 ? (
        <ScrollArea.Root className="search-scroll">
          <ScrollArea.Viewport className="search-viewport" ref={viewport}>
            <ScrollArea.Content>
              <Autocomplete.List
                aria-label="Results"
                className="search-results"
              >
                {(entry: Entry) => (
                  <Autocomplete.Item
                    className="search-result"
                    key={entry.h + entry.t}
                    render={
                      <Link href={entry.h} onNavigate={close} tabIndex={-1} />
                    }
                    value={entry}
                  >
                    <span className="search-title">{entry.t}</span>
                    <span className="search-page">{entry.p}</span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar className="scrollbar">
            <ScrollArea.Thumb className="scrollbar-thumb" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
      ) : null}
      <Autocomplete.Status
        className={
          results.length === 0 && status !== "" ? "search-empty" : "sr-only"
        }
      >
        {status}
      </Autocomplete.Status>
    </Autocomplete.Root>
  );
};

export { SearchPanel };
