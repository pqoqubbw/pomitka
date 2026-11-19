import { accessibleName } from "../core/accname";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf } from "../core/el";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "same-frame-names";

const sourceOf = (frame: HTMLIFrameElement): string => {
  const srcdoc = attrOf(frame, "srcdoc");

  if (srcdoc !== null) {
    return `srcdoc:${srcdoc}`;
  }

  return frame.src;
};

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const groups = new Map<string, HTMLIFrameElement[]>();

  for (const frame of root.querySelectorAll("iframe")) {
    if (ctx.isOwn(frame) || isAriaHidden(frame) || !isRendered(frame)) {
      continue;
    }

    const { name } = accessibleName(frame);

    if (name !== "") {
      groups.set(name, [...(groups.get(name) ?? []), frame]);
    }
  }

  return [...groups.values()].flatMap((frames) => {
    const sources = new Set(frames.map(sourceOf));
    const [first] = frames;

    if (first === undefined || sources.size < 2) {
      return [];
    }

    return [
      {
        data: {
          count: frames.length,
          name: accessibleName(first).name,
          sources: sources.size,
          where: describe(first),
        },
        node: first,
        reason: "frames with different content share one name",
        rule: RULE_ID,
        tier: "review",
      },
    ];
  });
};

const headline = (issue: Issue): string =>
  `${issue.data?.count} frames are all called “${issue.data?.name}”`;

const value = (issue: Issue): string => `${issue.data?.count} same names`;

const fix = (): Fix => ({
  code: 'title="Map of our office"',
  text: "give each frame a title that says what is inside it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["name", String(issue.data?.name)],
    ["frames", String(issue.data?.count)],
    ["different sources", String(issue.data?.sources)],
  ],
});

const frameNames: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "names",
    help: "screen readers list frames by name, so frames with different content need different names.",
    id: RULE_ID,
    label: "frame names",
    level: "a",
    title: "frames share one name",
    wcag: "4.1.2",
  },
  scope: "page",
  value,
};

export { frameNames };
