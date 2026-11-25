import type { IssueJson } from "../../report/json";
import type { Run } from "../run";
import { emptyReport } from "../util";
import type { Found as LiveFound } from "./hub";

const textField = (value: unknown): string =>
  typeof value === "string" ? value : "";

const numberField = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const issueOf = (issue: Record<string, unknown>): IssueJson => {
  const { fix, rect } = issue;
  const box = typeof rect === "object" && rect !== null ? rect : {};

  return {
    component: Array.isArray(issue.component)
      ? issue.component.filter(
          (name): name is string => typeof name === "string"
        )
      : [],
    data: {},
    element: textField(issue.element),
    fix: {
      text:
        typeof fix === "object" && fix !== null && "text" in fix
          ? textField(fix.text)
          : "",
    },
    headline: textField(issue.headline),
    id: textField(issue.id),
    level: issue.level === "a" || issue.level === "aaa" ? issue.level : "aa",
    markup: textField(issue.markup),
    rect: {
      height: numberField("height" in box ? box.height : 0),
      width: numberField("width" in box ? box.width : 0),
      x: numberField("x" in box ? box.x : 0),
      y: numberField("y" in box ? box.y : 0),
    },
    rule: textField(issue.rule),
    selector: textField(issue.selector),
    text: textField(issue.text),
    tier:
      issue.tier === "certain" || issue.tier === "improve"
        ? issue.tier
        : "review",
    wcag: textField(issue.wcag),
  };
};

const liveRun = (found: LiveFound, version: string): Run => ({
  complete: true,
  report: emptyReport(found.tab.url, {
    at: new Date(Date.now() - found.tab.ageMs).toISOString(),
    counts: found.counts,
    issues: found.issues.map((issue) => issueOf(issue)),
    level: found.level === "aaa" ? "aaa" : "aa",
    version,
  }),
  seconds: 0,
  url: found.tab.url,
});

const tabLine = (found: LiveFound): string => {
  const age = Math.round(found.tab.ageMs / 1000);
  let where = "in the background";

  if (found.tab.focused) {
    where = "focused";
  } else if (found.tab.visible) {
    where = "visible";
  }

  return `tab ${found.tab.url}, ${where}, checked ${age} s ago, rev ${found.rev}`;
};

const diffLine = (found: LiveFound): string | null => {
  if (found.reloaded === true) {
    return "the tab reloaded, so this is a fresh check.";
  }

  if (found.diff === undefined) {
    return null;
  }

  const { added, fixed, still } = found.diff;

  return `fixed ${fixed.length}, new ${added.length}, still ${still.length}`;
};

const otherTabs = (answer: unknown, origins: readonly string[]): string[] => {
  if (
    origins.length === 0 ||
    typeof answer !== "object" ||
    answer === null ||
    !("tabs" in answer) ||
    !Array.isArray(answer.tabs)
  ) {
    return [];
  }

  const urls = answer.tabs.flatMap((tab: unknown) =>
    typeof tab === "object" &&
    tab !== null &&
    "url" in tab &&
    typeof tab.url === "string"
      ? [tab.url]
      : []
  );

  return urls.length === 0
    ? []
    : [
        `open tabs are on ${urls.slice(0, 3).join(", ")}, not on this project's ${origins.join(", ")}`,
      ];
};

export { diffLine, liveRun, otherTabs, tabLine };
