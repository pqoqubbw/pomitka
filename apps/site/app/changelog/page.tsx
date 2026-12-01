import { readFileSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import type { ReactNode } from "react";

type Release = {
  changes: string[];
  date: string;
  version: string;
};

const SOURCE = path.join(process.cwd(), "../../CHANGELOG.md");
const HEADING = /^## (?<version>\S+) \((?<date>\d{4}-\d{2}-\d{2})\)$/u;
const CODE = /`(?<code>[^`]+)`/gu;
const DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

const metadata: Metadata = {
  description: "Every release of pomitka, the npm package and the extension.",
  title: "Changelog",
};

const releasesOf = (text: string): Release[] => {
  const releases: Release[] = [];

  for (const line of text.split("\n")) {
    const heading = HEADING.exec(line.trim())?.groups;
    const last = releases.at(-1);

    if (heading?.version !== undefined && heading.date !== undefined) {
      releases.push({
        changes: [],
        date: heading.date,
        version: heading.version,
      });
    } else if (last !== undefined && line.startsWith("- ")) {
      last.changes.push(line.slice(2).trim());
    } else if (
      last !== undefined &&
      last.changes.length > 0 &&
      line.startsWith("  ")
    ) {
      last.changes.push(`${last.changes.pop() ?? ""} ${line.trim()}`);
    }
  }

  return releases;
};

const inline = (text: string): ReactNode[] => {
  const parts: ReactNode[] = [];
  let at = 0;

  for (const match of text.matchAll(CODE)) {
    parts.push(
      text.slice(at, match.index),
      <code key={match.index}>{match.groups?.code}</code>
    );

    at = match.index + match[0].length;
  }

  parts.push(text.slice(at));

  return parts;
};

const ChangelogPage = () => {
  const releases = releasesOf(readFileSync(SOURCE, "utf-8"));

  return (
    <main>
      <h1>Changelog</h1>
      <p className="updated">
        Every release of pomitka. The npm package and the Chrome extension share
        one version.
      </p>

      {releases.length === 0 ? <p>No releases yet.</p> : null}

      {releases.map((release) => (
        <section className="release" id={release.version} key={release.version}>
          <h2>
            <a href={`#${release.version}`}>{release.version}</a>
          </h2>
          <time className="date" dateTime={release.date}>
            {DATE.format(new Date(`${release.date}T00:00:00Z`))}
          </time>
          <ul>
            {release.changes.map((change) => (
              <li key={change}>{inline(change)}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
};

export { metadata };
export default ChangelogPage;
