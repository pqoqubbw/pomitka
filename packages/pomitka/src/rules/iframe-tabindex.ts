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
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import type {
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
  closestOf(el, "[inert], [hidden]") === null &&
  el.checkVisibility(VISIBILITY_OPTIONS);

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

const tag = (ctx: RuleContext) =>
  ctx.target === "aaa"
    ? ({ level: "aaa", wcag: "2.1.3" } as const)
    : ({ level: "a", wcag: "2.1.1" } as const);

const isFrame = (el: Element): el is HTMLIFrameElement =>
  el.localName === "iframe" && "contentDocument" in el;

const readable = (el: Element): Document | null => {
  try {
    return isFrame(el) ? el.contentDocument : null;
  } catch {
    return null;
  }
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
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
    return {
      ...tag(ctx),
      data: { frame: attrOf(el, "src") ?? "" },
      reason:
        sandbox !== null &&
        !sandbox.toLowerCase().split(/\s+/u).includes(SAME_ORIGIN)
          ? "the frame is sandboxed, so its content cannot be read"
          : "the frame comes from another origin, so its content cannot be read",
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (loading(el, inner)) {
    return null;
  }

  const found = firstTabbable(inner);

  if (found === null) {
    return null;
  }

  return {
    ...tag(ctx),
    data: { frame: attrOf(el, "src") ?? "", inside: describe(found) },
    rule: RULE_ID,
    tier: "certain",
  };
};

const headline = (): string => "frame with tabbable content is skipped by tab";

const value = (): string => "tabindex -1";

const fix = (): Fix => ({
  text: "remove the negative tabindex so keyboard users can reach the content inside",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["frame", describe(issue.el)],
    ["tabbable inside", String(issue.data?.inside ?? "unknown")],
  ],
});

const iframeTabindex: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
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
