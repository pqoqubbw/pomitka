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
      className="tabset"
      onValueChange={(value: number) => {
        setActive(value);
      }}
      value={active}
    >
      <div className="code code-head">
        <div className="code-bar">
          <BaseTabs.List
            activateOnFocus
            aria-label="Setup"
            className="code-tabs"
          >
            {names.map((name, index) => (
              <BaseTabs.Tab className="code-tab" key={name} value={index}>
                {name}
              </BaseTabs.Tab>
            ))}
          </BaseTabs.List>
          <span className="code-end">
            {file === "" ? null : (
              <span className="code-title" data-kind="file">
                {file}
              </span>
            )}
            {copy}
          </span>
        </div>
      </div>
      {panels.map((panel, index) => (
        <BaseTabs.Panel
          className="code-tabpanel"
          keepMounted
          key={names[index] ?? index}
          value={index}
        >
          {panel}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
};

export { Tabs };
