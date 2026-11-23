import { accessibleName } from "../core/accname";
import { explicitRole } from "../core/aria";
import { DOC } from "../core/doc";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import { inPresentationalChildren } from "../core/presentational";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const PRESENTATIONAL = new Set(["none", "presentation"]);

const SVG_ROLES: ReadonlySet<string> = new Set([
  "graphics-document",
  "graphics-symbol",
]);

const SVG_NS = "http://www.w3.org/2000/svg";

const ID_SPLIT = /\s+/u;

const MEDIA_TYPE = /^(?:image|audio|video)\//iu;

const MEDIA_FILE =
  /\.(?:apng|avif|bmp|gif|ico|jpe?g|png|svg|webp|mp3|m4a|oga|ogg|opus|wav|flac|mp4|m4v|mov|ogv|webm)(?:[?#]|$)/iu;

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
  (el instanceof HTMLInputElement ? [...(el.labels ?? [])] : []).some(
    (label) => (label.textContent?.trim() ?? "") !== ""
  );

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

const isElement = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

const fallbackShowing = (el: Element): boolean =>
  [...el.childNodes].some((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent?.trim() ?? "") === "") {
        return false;
      }

      const range = DOC.createRange(el.ownerDocument);

      range.selectNodeContents(node);

      return range.getClientRects().length > 0;
    }

    return (
      isElement(node) && node.localName !== "param" && node.checkVisibility()
    );
  });

const hasFallback = (el: Element): boolean =>
  [...el.childNodes].some((node) =>
    node.nodeType === Node.TEXT_NODE
      ? Boolean(node.textContent?.trim())
      : isElement(node) && node.localName !== "param"
  );

const objectSkipped = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.width < 1 || rect.height < 1 || fallbackShowing(el);
};

const objectFinding = (el: Element, kind: string): Finding => {
  if (kind !== "object") {
    return {
      data: { kind: "object" },
      reason: "the object has no type, so it may not be an image or media",
      rule: "image-alt",
      tier: "review",
    };
  }

  return hasFallback(el)
    ? {
        data: { kind },
        reason: "the fallback content shows if the resource fails to load",
        rule: "image-alt",
        tier: "review",
      }
    : { data: { kind }, rule: "image-alt", tier: "certain" };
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
      ? { data: { kind }, rule: "image-alt", tier: "certain" }
      : {
          data: { kind },
          reason: "some browsers name an image button from its value",
          rule: "image-alt",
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

  return unsure
    ? {
        data: { kind },
        reason: "the name may come from shadow dom or generated content",
        rule: "image-alt",
        tier: "review",
      }
    : { data: { kind }, rule: "image-alt", tier: "certain" };
};

const headline = (issue: Issue): string =>
  issue.data?.kind === "image" || issue.data?.kind === "image button"
    ? `${issue.data.kind} has no alt text`
    : `${issue.data?.kind} has no accessible name`;

const value = (): string => "no alt";

const fix = (issue: Issue): Fix =>
  issue.el.localName === "img" || issue.el.localName === "input"
    ? {
        code: 'alt="…"',
        text: 'describe the image, or use alt="" if it is decoration',
      }
    : {
        code: 'aria-label="…"',
        text: "describe the graphic, or hide it with aria-hidden if it is decoration",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.kind)],
    ["where", describe(issue.el)],
  ],
});

const imageAlt: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "names",
    gate: { attrs: ["role"], tags: ["img", "svg", "object", "input"] },
    help: 'screen readers cannot describe an image without text. add alt, or alt="" when it is decoration.',
    id: "image-alt",
    label: "image alt",
    level: "a",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "image has no text alternative",
    wcag: "1.1.1",
  },
  scope: "element",
  value,
};

export { imageAlt };
