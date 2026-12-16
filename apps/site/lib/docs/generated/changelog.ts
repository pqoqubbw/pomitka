import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type Page = { title: string; description: string; markdown: string };

type Release = { changes: string[]; date: string; version: string };

const HEADING = /^## (?<version>\S+) \((?<date>\d{4}-\d{2}-\d{2})\)$/u;

const DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

const ROOT_MARK = "pnpm-workspace.yaml";

const changelogPath = (from: string = process.cwd()): string => {
  const here = path.resolve(from);

  if (existsSync(path.join(here, ROOT_MARK))) {
    return path.join(here, "CHANGELOG.md");
  }

  const up = path.dirname(here);

  if (up === here) {
    throw new Error(`can't find ${ROOT_MARK} above ${from}`);
  }

  return changelogPath(up);
};

const releasesOf = (text: string): Release[] => {
  const releases: Release[] = [];
  let open = false;

  for (const line of text.split("\n")) {
    const heading = HEADING.exec(line.trim())?.groups;
    const last = releases.at(-1);

    if (heading?.version !== undefined && heading.date !== undefined) {
      releases.push({ changes: [], date: heading.date, version: heading.version });
      open = true;
    } else if (line.startsWith("## ")) {
      open = false;
    } else if (open && last !== undefined && line.startsWith("- ")) {
      last.changes.push(line.slice(2).trim());
    } else if (
      open &&
      last !== undefined &&
      last.changes.length > 0 &&
      line.startsWith("  ")
    ) {
      last.changes.push(`${last.changes.pop() ?? ""} ${line.trim()}`);
    }
  }

  return releases;
};

const releaseSection = (release: Release): string =>
  [
    `## ${release.version}`,
    DATE.format(new Date(`${release.date}T00:00:00Z`)),
    release.changes.map((change) => `- ${change}`).join("\n"),
  ].join("\n\n");

const markdownOf = (): Page => {
  const releases = releasesOf(readFileSync(changelogPath(), "utf-8"));

  return {
    description:
      "Every release, newest first. The npm package and the Chrome extension share one version.",
    markdown: `${releases.map((release) => releaseSection(release)).join("\n\n")}\n`,
    title: "Changelog",
  };
};

export { markdownOf, releasesOf };
