import Link from "next/link";

import type { Doc } from "../lib/docs/pages";

type Props = {
  next: Doc | null;
  previous: Doc | null;
};

const Pager = ({ next, previous }: Props) => (
  <nav aria-label="Pages" className="pager">
    {previous === null ? null : (
      <Link className="pager-card" data-side="previous" href={previous.href}>
        <span className="pager-label">Previous</span>
        <span className={previous.mono ? "pager-title mono" : "pager-title"}>
          {previous.label}
        </span>
      </Link>
    )}
    {next === null ? null : (
      <Link className="pager-card" data-side="next" href={next.href}>
        <span className="pager-label">Next</span>
        <span className={next.mono ? "pager-title mono" : "pager-title"}>
          {next.label}
        </span>
      </Link>
    )}
  </nav>
);

export { Pager };
