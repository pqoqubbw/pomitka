import { DOC } from "../core/doc";
import { styleOf } from "../core/dom";
import { attrOf } from "../core/el";
import type { CardCopy, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "touch-action";

const SCROLLS = new Set(["auto", "scroll"]);

const PAGE_SLACK = 48;

const OWN_GESTURES = new Set(["application", "slider", "scrollbar"]);

const OWN_GESTURE_TAGS = new Set([
  "canvas",
  "video",
  "iframe",
  "img",
  "svg",
  "input",
]);

const hasOwnGestures = (el: Element): boolean => {
  if (OWN_GESTURE_TAGS.has(el.localName)) {
    return true;
  }

  const roles = (attrOf(el, "role") ?? "").trim().toLowerCase().split(/\s+/u);

  return roles.some((role) => OWN_GESTURES.has(role));
};

const scrollsBox = (el: Element, style: CSSStyleDeclaration): boolean =>
  (SCROLLS.has(style.overflowY) && el.scrollHeight > el.clientHeight + 1) ||
  (SCROLLS.has(style.overflowX) && el.scrollWidth > el.clientWidth + 1);

const CLIPS = new Set(["hidden", "clip"]);

const viewportClips = (
  doc: Document,
  axis: "overflowX" | "overflowY"
): boolean => {
  const root = getComputedStyle(DOC.documentElement(doc))[axis];
  const body = DOC.body(doc);
  const own =
    root === "visible" && body !== null ? getComputedStyle(body)[axis] : root;

  return CLIPS.has(own);
};

const scrollsPage = (doc: Document): boolean => {
  const page = DOC.scrollingElement(doc);

  if (page === null) {
    return false;
  }

  return (
    (page.scrollHeight > page.clientHeight + PAGE_SLACK &&
      !viewportClips(doc, "overflowY")) ||
    (page.scrollWidth > page.clientWidth + PAGE_SLACK &&
      !viewportClips(doc, "overflowX"))
  );
};

const where = (el: Element): string => {
  const doc = el.ownerDocument;

  if (el === DOC.documentElement(doc) || el === DOC.body(doc)) {
    return "page";
  }

  return "scroller";
};

const check = (el: Element): Finding | null => {
  const style = styleOf(el);

  if (style.touchAction !== "none" || hasOwnGestures(el)) {
    return null;
  }

  const kind = where(el);

  if (
    kind === "page" ? !scrollsPage(el.ownerDocument) : !scrollsBox(el, style)
  ) {
    return null;
  }

  return { data: { kind }, rule: RULE_ID, tier: "improve" };
};

const headline = (issue: Issue): string =>
  issue.data?.kind === "page"
    ? "touch-action blocks page scrolling"
    : "touch-action blocks scrolling here";

const value = (): string => "scroll blocked";

const fix = (): Fix => ({
  code: "touch-action: manipulation;",
  text: "allow panning and pinch zoom, and keep touch-action: none only on the part that handles its own gestures",
});

const card = (issue: Issue): CardCopy => ({
  line:
    issue.data?.kind === "page"
      ? "Panning and pinch zoom work again"
      : "Touch scrolls this box again",
  sheet: [
    { kind: "code", sign: "-", text: "touch-action: none;" },
    { kind: "code", sign: "+", text: "touch-action: manipulation;" },
    { kind: "note", text: "keep none on gesture areas only" },
  ],
});

const touchAction: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-touch",
    help: "this block sets touch-action: none, which stops scrolling and pinch zoom in it",
    id: RULE_ID,
    label: "touch action",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "scrolling is blocked here",
    wcag: "",
  },
  scope: "element",
  value,
};

export { touchAction };
