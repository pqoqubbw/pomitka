"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useState } from "react";
import type { ReactNode } from "react";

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
  const names = parseList(labels);
  const files = parseList(titles);
  const panels = [children]
    .flat()
    .filter((child) => typeof child === "object" && child !== null);
  const [active, setActive] = useState(0);
  const file = files[active] ?? "";

  return (
    <BaseTabs.Root
      className="flex min-w-0 flex-col"
      data-tabset=""
      onValueChange={(value: number) => {
        setActive(value);
      }}
      value={active}
    >
      <div
        className="flex min-w-0 flex-col rounded-[11px] rounded-b-none bg-bg-subtle px-[3.5px]"
        data-code="head"
      >
        <div className="flex h-10 flex-none items-center justify-between gap-3 px-[12.5px]">
          <BaseTabs.List
            activateOnFocus
            aria-label="Setup"
            className="flex h-10 gap-4"
          >
            {names.map((name, index) => (
              <BaseTabs.Tab
                className="relative h-10 p-0 text-13 font-medium text-fg-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:after:absolute focus-visible:after:inset-x-[-6px] focus-visible:after:inset-y-2 focus-visible:after:rounded-[1px] focus-visible:after:outline-2 focus-visible:after:outline-fg aria-selected:text-fg"
                key={name}
                value={index}
              >
                {name}
              </BaseTabs.Tab>
            ))}
          </BaseTabs.List>
          <span className="flex items-center gap-3">
            {file === "" ? null : (
              <span className="font-mono text-12 tracking-0 text-fg-muted">
                {file}
              </span>
            )}
            {copy}
          </span>
        </div>
      </div>
      {panels.map((panel, index) => (
        <BaseTabs.Panel keepMounted key={names[index] ?? index} value={index}>
          {panel}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
};

export { Tabs };
