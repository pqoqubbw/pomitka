"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

type Props = {
  children?: ReactNode;
  copy: ReactNode;
  labels: string;
  titles: string;
};

const parseList = (text: string): string[] => {
  const value: unknown = JSON.parse(text);

  return Array.isArray(value) ? value.map(String) : [];
};

const Tabs = ({ children, copy, labels, titles }: Props) => {
  const id = useId();
  const names = parseList(labels);
  const files = parseList(titles);
  const panels = [children]
    .flat()
    .filter((child) => typeof child === "object" && child !== null);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = names.length - 1;
    const keys: Record<string, number> = {
      ArrowLeft: active === 0 ? last : active - 1,
      ArrowRight: active === last ? 0 : active + 1,
      End: last,
      Home: 0,
    };
    const next = keys[event.key];

    if (next === undefined) {
      return;
    }

    event.preventDefault();
    setActive(next);
    const tabs =
      list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]");

    tabs?.[next]?.focus();
  };

  return (
    <div className="tabset">
      <div className="code code-head">
        <div className="code-bar">
          <div
            aria-label="Setup"
            className="code-tabs"
            ref={list}
            role="tablist"
          >
            {names.map((name, index) => (
              <button
                aria-controls={`${id}-panel-${index}`}
                aria-selected={index === active}
                className="code-tab"
                id={`${id}-tab-${index}`}
                key={name}
                onClick={() => {
                  setActive(index);
                }}
                onKeyDown={move}
                role="tab"
                tabIndex={index === active ? 0 : -1}
                type="button"
              >
                {name}
              </button>
            ))}
          </div>
          <span className="code-end">
            {files[active] === "" || files[active] === undefined ? null : (
              <span className="code-title" data-kind="file">
                {files[active]}
              </span>
            )}
            {copy}
          </span>
        </div>
      </div>
      {panels.map((panel, index) => (
        <div
          aria-labelledby={`${id}-tab-${index}`}
          className="code-tabpanel"
          hidden={index !== active}
          id={`${id}-panel-${index}`}
          key={names[index] ?? index}
          role="tabpanel"
        >
          {panel}
        </div>
      ))}
    </div>
  );
};

export { Tabs };
