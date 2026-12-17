"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { COPIED } from "../../../packages/pomitka/src/ui/metrics";

type Props = {
  copy: ReactNode;
  done: ReactNode;
};

const visibleCode = (button: HTMLElement | null): string => {
  const own = button?.closest<HTMLElement>("[data-code]");
  const block =
    own === null || own === undefined || own.dataset.code === "head"
      ? button?.closest("[data-tabset]")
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
        className="group relative -m-1.5 grid size-6 flex-none place-items-center rounded-[1px] p-0 text-fg-muted transition-colors hover:text-fg in-data-[solo=many]:-mt-0.5"
        data-copied={copied ? "" : undefined}
        onClick={onClick}
        ref={ref}
        type="button"
      >
        <span aria-hidden="true" className="grid">
          <span className="flex transition-[opacity,scale,filter] duration-(--slow) [grid-area:1/1] group-data-copied:scale-(--swap-scale) group-data-copied:opacity-0 group-data-copied:blur-(--swap-blur) motion-reduce:transition-opacity motion-reduce:duration-(--fast) motion-reduce:group-data-copied:scale-100 motion-reduce:group-data-copied:filter-none">
            {copy}
          </span>
          <span className="flex scale-(--swap-scale) opacity-0 blur-(--swap-blur) transition-[opacity,scale,filter] duration-(--slow) [grid-area:1/1] group-data-copied:scale-100 group-data-copied:opacity-100 group-data-copied:filter-none motion-reduce:scale-100 motion-reduce:filter-none motion-reduce:transition-opacity motion-reduce:duration-(--fast)">
            {done}
          </span>
        </span>
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
};

export { CopyButton };
