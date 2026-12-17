"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { COPIED } from "../../../packages/pomitka/src/ui/metrics";

type Props = {
  copy: ReactNode;
  done: ReactNode;
};

const visibleCode = (button: HTMLElement | null): string => {
  const own = button?.closest(".code");
  const block =
    own === null || own === undefined || own.classList.contains("code-head")
      ? button?.closest(".tabset")
      : own;
  const pre = [...(block?.querySelectorAll("pre") ?? [])].find(
    (node) => node.closest("[hidden]") === null
  );

  return pre?.textContent ?? "";
};

const CopyButton = ({ copy, done }: Props) => {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  const copyNow = async () => {
    await navigator.clipboard.writeText(visibleCode(ref.current));
    clearTimeout(timer.current);
    setCopied(true);

    timer.current = setTimeout(() => {
      setCopied(false);
    }, COPIED);
  };

  const onClick = () => {
    copyNow().catch(() => {
      setCopied(false);
    });
  };

  return (
    <>
      <button
        aria-label="Copy code"
        className="copy"
        data-copied={copied ? "" : undefined}
        onClick={onClick}
        ref={ref}
        type="button"
      >
        <span aria-hidden="true" className="copy-glyphs">
          <span className="copy-from">{copy}</span>
          <span className="copy-to">{done}</span>
        </span>
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
};

export { CopyButton };
