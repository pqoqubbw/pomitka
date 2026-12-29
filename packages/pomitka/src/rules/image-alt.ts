import { accessibleName, labelsOf } from "../core/accname";
import { explicitRole } from "../core/aria";
import { DOC } from "../core/doc";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  isElementNode,
  isPicture,
  isTextNode,
} from "../core/el";
import { PRESENTATIONAL } from "../core/keywords";
import { inPresentationalChildren } from "../core/presentational";
import { UNSURE_REASON } from "../core/reasons";
import { code, note } from "../core/sheet";
import { SVG_NS } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "image-alt";

const SVG_ROLES: ReadonlySet<string> = new Set([
  "graphics-document",
  "graphics-symbol",
]);

const ID_SPLIT = /\s+/u;

const UNTYPED_REASON =
  "the object has no type, so it may not be an image or media";

const EMPTY_REASON = "the image has no source yet, so nothing is drawn";

const MEDIA_TYPE = /^(?:image|audio|video)\//iu;

const MEDIA_FILE =
  /\.(?:apng|avif|bmp|gif|ico|jpe?g|png|svg|webp|mp3|m4a|oga|ogg|opus|wav|flac|mp4|m4v|mov|ogv|webm)(?:[?#]|$)/iu;

const SLOT_REASON =
  "the label is on a slot, where aria is not allowed and some browsers ignore it";

const labelsSlot = (el: Element): boolean =>
  el.localName === "slot" &&
  ((attrOf(el, "aria-label") ?? "").trim() !== "" ||
    (attrOf(el, "aria-labelledby") ?? "").trim() !== "");

const objectKind = (el: Element): string | null => {
  const data = attrOf(el, "data")?.trim() ?? "";
  const type = attrOf(el, "type")?.trim() ?? "";

  if (data === "") {
    return null;
  }

  if (MEDIA_TYPE.test(type)) {
    return "object";
  }

  return type === "" && MEDIA_FILE.test(data) ? "object without a type" : null;
};

const isImageInput = (el: Element): boolean =>
  el instanceof HTMLInputElement && el.type === "image";

const labelledbyResolves = (el: Element, ctx: RuleContext): boolean =>
  (attrOf(el, "aria-labelledby") ?? "")
    .trim()
    .split(ID_SPLIT)
    .some((id) => id !== "" && ctx.byId(el, id) !== null);

const imageInputNamed = (el: Element, ctx: RuleContext): boolean =>
  Boolean(attrOf(el, "alt")?.trim()) ||
  Boolean(attrOf(el, "aria-label")?.trim()) ||
  labelledbyResolves(el, ctx) ||
  Boolean(attrOf(el, "title")?.trim()) ||
  labelsOf(el).some((label) => (label.textContent?.trim() ?? "") !== "");

const kindOf = (el: Element): string | null => {
  if (isImageInput(el)) {
    return "image button";
  }

  const role = explicitRole(el);

  if (el.localName === "img") {
    if (hasAttrOf(el, "alt") || (role !== null && role !== "img")) {
      return null;
    }

    return "image";
  }

  if (el.namespaceURI === SVG_NS && role !== null && SVG_ROLES.has(role)) {
    return `${el.localName} with role="${role}"`;
  }

  if (el.localName === "object" && role === null) {
    return objectKind(el);
  }

  return role === "img" ? `${el.localName} with role="img"` : null;
};

const fallbackShowing = (el: Element): boolean =>
  [...el.childNodes].some((node) => {
    if (isTextNode(node)) {
      if ((node.textContent?.trim() ?? "") === "") {
        return false;
      }

      const range = DOC.createRange(el.ownerDocument);

      range.selectNodeContents(node);

      return range.getClientRects().length > 0;
    }

    return (
      isElementNode(node) &&
      node.localName !== "param" &&
      node.checkVisibility()
    );
  });

const hasFallback = (el: Element): boolean =>
  [...el.childNodes].some((node) =>
    isTextNode(node)
      ? Boolean(node.textContent?.trim())
      : isElementNode(node) && node.localName !== "param"
  );

const objectSkipped = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.width < 1 || rect.height < 1 || fallbackShowing(el);
};

const objectFinding = (el: Element, kind: string): Finding => {
  if (kind !== "object") {
    return {
      data: { kind: "object" },
      reason: UNTYPED_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  return hasFallback(el)
    ? {
        data: { kind },
        reason: "the fallback content shows if the resource fails to load",
        rule: RULE_ID,
        tier: "review",
      }
    : { data: { kind }, rule: RULE_ID, tier: "certain" };
};

const isEmptyImage = (el: Element): boolean =>
  isPicture(el) &&
  el.currentSrc === "" &&
  (attrOf(el, "src") ?? "").trim() === "" &&
  (attrOf(el, "srcset") ?? "").trim() === "";

const imageFinding = (el: Element, kind: string, unsure: boolean): Finding => {
  if (labelsSlot(el)) {
    return {
      data: { kind },
      reason: SLOT_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  const empty = isEmptyImage(el);

  return unsure || empty
    ? {
        data: { kind },
        reason: empty ? EMPTY_REASON : UNSURE_REASON,
        rule: RULE_ID,
        tier: "review",
      }
    : { data: { kind }, rule: RULE_ID, tier: "certain" };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const kind = kindOf(el);

  if (
    kind === null ||
    isAriaHidden(el) ||
    isInert(el) ||
    !isRendered(el) ||
    inPresentationalChildren(el)
  ) {
    return null;
  }

  if (PRESENTATIONAL.has(explicitRole(el) ?? "")) {
    return null;
  }

  if (isImageInput(el)) {
    if (imageInputNamed(el, ctx)) {
      return null;
    }

    return (attrOf(el, "value")?.trim() ?? "") === ""
      ? { data: { kind }, rule: RULE_ID, tier: "certain" }
      : {
          data: { kind },
          reason: "some browsers name an image button from its value",
          rule: RULE_ID,
          tier: "review",
        };
  }

  const media = kind === "object" || kind === "object without a type";

  if (media && objectSkipped(el)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);

  if (name !== "") {
    return null;
  }

  if (media) {
    return objectFinding(el, kind);
  }

  return imageFinding(el, kind, unsure);
};

const headline = (): string => "no accessible name";

const value = (): string => "no alt";

const fixOf = (issue: Issue): Fix =>
  issue.el.localName === "img" || issue.el.localName === "input"
    ? {
        code: 'alt="…"',
        text: 'describe the image in alt, or use alt="" if it is decoration',
      }
    : {
        code: 'aria-label="…"',
        text: "describe the graphic, or hide it with aria-hidden if it is decoration",
      };

const fix = (issue: Issue): Fix =>
  issue.reason === SLOT_REASON
    ? {
        code: '<span role="img" aria-label="…"><slot></slot></span>',
        text: "move the role and the label from the slot to an element around it",
      }
    : fixOf(issue);

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.kind)],
    ["where", describe(issue.el)],
  ],
});

const objectLine = (issue: Issue): string => {
  if (issue.tier === "certain") {
    return "Read with no name or fallback";
  }

  return issue.reason === UNTYPED_REASON
    ? "No type, so it may not be media"
    : "Its fallback shows only if it fails";
};

const lineOf = (issue: Issue): string => {
  const kind = String(issue.data?.kind);

  if (kind === "image button") {
    return issue.tier === "review"
      ? "Some browsers use its value as name"
      : "Read as a generic submit button";
  }

  if (kind === "object") {
    return objectLine(issue);
  }

  if (issue.reason === EMPTY_REASON) {
    return "Has no source yet, so nothing is drawn";
  }

  if (issue.reason === SLOT_REASON) {
    return "Browsers may ignore a label on a slot";
  }

  if (issue.tier === "review") {
    return "Name may come from CSS or shadow DOM";
  }

  if (kind === "image") {
    return (attrOf(issue.el, "src")?.trim() ?? "") === ""
      ? "Read with no name"
      : "May be read out as its file name";
  }

  return "Read as just “image”";
};

const card = (issue: Issue): CardCopy => {
  const tag = issue.el.localName;
  const line = lineOf(issue);

  if (issue.reason === SLOT_REASON) {
    return {
      line,
      sheet: [
        code("+", '<span role="img" aria-label="…">'),
        note("around the slot"),
      ],
    };
  }

  if (tag === "input") {
    return { line, sheet: [code("+", 'alt="…"')] };
  }

  return tag === "img"
    ? {
        line,
        sheet: [code("+", 'alt="…"'), note('or alt="" if decorative')],
      }
    : {
        line,
        sheet: [
          code("+", 'aria-label="…"'),
          note("or aria-hidden if decorative"),
        ],
      };
};

const imageAlt: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Alt text?",
    family: "names",
    gate: { attrs: ["role"], tags: ["img", "svg", "object", "input"] },
    help: 'screen readers cannot describe an image without text. add alt, or alt="" when it is decoration.',
    id: RULE_ID,
    label: "no alt",
    level: "a",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "image has no alt text",
    wcag: "1.1.1",
  },
  scope: "element",
  value,
};

export { imageAlt };
