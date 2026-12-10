import { accessibleName } from "../core/accname";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import { code, note } from "../core/sheet";
import { clip } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "same-frame-names";

const NESTING = 3;

const BLANK = "about:blank";

const pending = (frame: HTMLIFrameElement, doc: Document): boolean => {
  const src = attrOf(frame, "src")?.trim() ?? "";

  return (
    doc.URL === BLANK &&
    (hasAttrOf(frame, "srcdoc") || (src !== "" && src !== BLANK))
  );
};

const loadedOf = (frame: HTMLIFrameElement): Document | null => {
  try {
    const doc = frame.contentDocument;

    return doc !== null && doc.readyState === "complete" && !pending(frame, doc)
      ? doc
      : null;
  } catch {
    return null;
  }
};

const sourceOf = (frame: HTMLIFrameElement): string => {
  const doc = loadedOf(frame);

  if (doc !== null && doc.URL !== "about:srcdoc" && doc.URL !== "about:blank") {
    return doc.URL.split("#")[0] ?? doc.URL;
  }

  const srcdoc = attrOf(frame, "srcdoc");

  if (srcdoc !== null) {
    return `srcdoc:${srcdoc}`;
  }

  return frame.src;
};

const contentOf = (frame: HTMLIFrameElement): string | null =>
  loadedOf(frame)?.documentElement.outerHTML ?? null;

const sameContent = (frames: readonly HTMLIFrameElement[]): boolean => {
  const [first] = frames;
  const content = first === undefined ? null : contentOf(first);

  return (
    content !== null && frames.every((frame) => contentOf(frame) === content)
  );
};

const isFrame = (el: Element): el is HTMLIFrameElement =>
  el.localName === "iframe" && "contentDocument" in el;

const framesIn = (
  root: ParentNode,
  ctx: RuleContext,
  depth: number,
  out: HTMLIFrameElement[]
): void => {
  for (const frame of root.querySelectorAll("iframe")) {
    if (
      !isFrame(frame) ||
      ctx.isOwn(frame) ||
      isAriaHidden(frame) ||
      !isRendered(frame)
    ) {
      continue;
    }

    out.push(frame);

    const inner = depth < NESTING ? loadedOf(frame) : null;

    if (inner !== null) {
      framesIn(inner, ctx, depth + 1, out);
    }
  }
};

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const groups = new Map<string, HTMLIFrameElement[]>();
  const frames: HTMLIFrameElement[] = [];

  framesIn(root, ctx, 0, frames);

  for (const frame of frames) {
    const { name } = accessibleName(frame);

    if (name !== "") {
      groups.set(name, [...(groups.get(name) ?? []), frame]);
    }
  }

  return [...groups.values()].flatMap((group) => {
    const sources = new Set(group.map(sourceOf));
    const [first] = group;

    if (first === undefined || sources.size < 2 || sameContent(group)) {
      return [];
    }

    return [
      {
        data: {
          count: group.length,
          name: accessibleName(first).name,
          sources: sources.size,
          where: describe(first),
        },
        node: first,
        reason: "screen readers list frames by name, so these sound identical",
        rule: RULE_ID,
        tier: "review",
      },
    ];
  });
};

const ROW_MAX = 34;

const headline = (issue: Issue): string =>
  `${issue.data?.count} frames share this name`;

const card = (issue: Issue): CardCopy => {
  const label = attrOf(issue.el, "aria-label")?.trim() ?? "";
  const attribute = label === "" ? "title" : "aria-label";
  const name = String(issue.data?.name);
  const short = clip(name, ROW_MAX - attribute.length - 3);

  return {
    line: "But they load different pages",
    sheet: [
      code("-", `${attribute}="${short}"`),
      code("+", `${attribute}="…"`),
      note("say what each one shows"),
    ],
  };
};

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Same name?",
    family: "names",
    help: "screen readers list frames by name, so frames with different content need different names.",
    id: RULE_ID,
    label: "frame names",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "frames with different content share a name",
    wcag: "4.1.2",
  },
  scope: "page",
  value,
};

export { frameNames };
