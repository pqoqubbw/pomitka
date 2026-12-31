import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  isFocusable,
  isInert,
  VISIBILITY_OPTIONS,
  behindModal,
} from "../core/dom";
import { attrOf, checkVisibilityOf, closestOf, hasAttrOf } from "../core/el";
import { FIELD_TAGS } from "../core/keywords";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "iframe-tabindex";

const BLANK = "about:blank";

const SAME_ORIGIN = "allow-same-origin";

const TINY_VIEWPORT = 1;

const negativeTabIndex = (el: Element): boolean => {
  const raw = attrOf(el, "tabindex")?.trim() ?? "";

  return /^-0*[1-9]/u.test(raw);
};

const loading = (frame: Element, doc: Document): boolean => {
  if (DOC.readyState(doc) !== "complete") {
    return true;
  }

  const src = attrOf(frame, "src")?.trim() ?? "";
  const pending = hasAttrOf(frame, "srcdoc") || (src !== "" && src !== BLANK);

  return pending && doc.URL === BLANK;
};

const tabbable = (el: Element): boolean =>
  isFocusable(el) &&
  !isInert(el) &&
  closestOf(el, "[hidden]") === null &&
  checkVisibilityOf(el, VISIBILITY_OPTIONS);

const firstTabbable = (doc: Document): Element | null => {
  if (doc.designMode === "on" && DOC.body(doc) !== null) {
    return DOC.body(doc);
  }

  for (const el of DOC.querySelectorAll(doc, FOCUSABLE)) {
    if (tabbable(el)) {
      return el;
    }
  }

  return null;
};

const LEVELS = [
  { level: "a", wcag: "2.1.1" },
  { level: "aaa", wcag: "2.1.3" },
] as const;

const tagged = (finding: Finding, ctx: RuleContext): Finding[] =>
  LEVELS.filter((item) => item.level === "a" || ctx.target === "aaa").map(
    (item) => ({
      ...finding,
      data: { ...finding.data, attribute: item.wcag },
      level: item.level,
      wcag: item.wcag,
    })
  );

const isFrame = (el: Element): el is HTMLIFrameElement =>
  el.localName === "iframe" && "contentDocument" in el;

const readable = (el: Element): Document | null => {
  try {
    return isFrame(el) ? el.contentDocument : null;
  } catch {
    return null;
  }
};

const kindOf = (el: Element): string => {
  if (el.localName === "a" || el.localName === "area") {
    return "a link";
  }

  if (el.localName === "button" || el.localName === "summary") {
    return "a button";
  }

  if (FIELD_TAGS.has(el.localName)) {
    return "a field";
  }

  return el.localName === "body" ? "editable text" : "a control";
};

const check = (el: Element, ctx: RuleContext): Finding[] | null => {
  if (
    el.localName !== "iframe" ||
    !negativeTabIndex(el) ||
    isInert(el) ||
    isAriaHidden(el) ||
    behindModal(el)
  ) {
    return null;
  }

  const rect = el.getBoundingClientRect();

  if (
    rect.width < TINY_VIEWPORT ||
    rect.height < TINY_VIEWPORT ||
    el.clientWidth <= TINY_VIEWPORT ||
    el.clientHeight <= TINY_VIEWPORT
  ) {
    return null;
  }

  const sandbox = attrOf(el, "sandbox");
  const inner = readable(el);

  if (inner === null) {
    return tagged(
      {
        data: { frame: attrOf(el, "src") ?? "" },
        reason:
          sandbox !== null &&
          !sandbox.toLowerCase().split(/\s+/u).includes(SAME_ORIGIN)
            ? "couldn't read inside the sandboxed frame"
            : "couldn't read inside the frame, it comes from another origin",
        rule: RULE_ID,
        tier: "review",
      },
      ctx
    );
  }

  if (loading(el, inner)) {
    return null;
  }

  const found = firstTabbable(inner);

  if (found === null) {
    return null;
  }

  return tagged(
    {
      data: {
        frame: attrOf(el, "src") ?? "",
        inside: describe(found),
        kind: kindOf(found),
      },
      rule: RULE_ID,
      tier: "certain",
    },
    ctx
  );
};

const headline = (issue: Issue): string =>
  issue.tier === "certain"
    ? "tab can't reach the frame content"
    : "tab may not reach the frame content";

const card = (issue: Issue): CardCopy => {
  const own = code(
    "",
    `tabIndex={${attrOf(issue.el, "tabindex")?.trim() ?? "-1"}}`
  );

  return issue.tier === "certain"
    ? {
        line: `It holds ${issue.data?.kind ?? "a control"} that Tab skips`,
        sheet: [own],
      }
    : {
        line: "Couldn't read inside the frame",
        sheet: [own, note("remove it if the frame has links")],
      };
};

const value = (): string => "frame skipped";

const fix = (): Fix => ({
  text: 'remove tabindex="-1" from the frame',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["frame", describe(issue.el)],
    ["tabbable inside", String(issue.data?.inside ?? "unknown")],
  ],
});

const iframeTabindex: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Frame?",
    family: "focus",
    gate: { tags: ["iframe"] },
    help: "a negative tabindex on a frame takes everything inside it out of the tab order.",
    id: RULE_ID,
    label: "frame tabindex",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "frame content is out of the tab order",
    wcag: "2.1.1",
  },
  scope: "element",
  value,
};

export { iframeTabindex };
