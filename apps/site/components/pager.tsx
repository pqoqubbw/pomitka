import Link from "next/link";

import type { Doc } from "../lib/docs/pages";

type Props = {
  next: Doc | null;
  previous: Doc | null;
};

type CardProps = {
  doc: Doc;
  side: "next" | "previous";
};

const Card = ({ doc, side }: CardProps) => (
  <Link
    className={`flex min-w-0 flex-[1_1_0] flex-col gap-1 rounded-[11px] p-4 no-underline [box-shadow:inset_0_0_0_1px_var(--color-border)] transition-shadow only:flex-[0_1_312px] hover:[box-shadow:inset_0_0_0_1px_var(--color-border-strong)] max-md:flex-none max-md:only:flex-none ${side === "next" ? "ml-auto items-end text-end max-md:ml-0" : ""}`}
    href={doc.href}
  >
    <span className="text-13 text-fg-subtle">
      {side === "next" ? "Next" : "Previous"}
    </span>
    <span
      className={
        doc.mono
          ? "font-mono text-14 leading-15 font-medium tracking-15 text-fg"
          : "text-15 font-medium text-fg"
      }
    >
      {doc.label}
    </span>
  </Link>
);

const Pager = ({ next, previous }: Props) => (
  <nav aria-label="Pages" className="flex gap-4 pt-6 max-md:flex-col">
    {previous === null ? null : <Card doc={previous} side="previous" />}
    {next === null ? null : <Card doc={next} side="next" />}
  </nav>
);

export { Pager };
