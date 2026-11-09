import { accessibleName } from "../core/accname";
import { explicitRole } from "../core/aria";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { inPresentationalChildren } from "../core/presentational";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const PRESENTATIONAL = new Set(["none", "presentation"]);

const isImageInput = (el: Element): boolean =>
  el instanceof HTMLInputElement && el.type === "image";

const imageInputNamed = (el: Element): boolean =>
  Boolean(el.getAttribute("alt")?.trim()) ||
  Boolean(el.getAttribute("aria-label")?.trim()) ||
  Boolean(el.getAttribute("aria-labelledby")?.trim()) ||
  Boolean(el.getAttribute("title")?.trim());

const kindOf = (el: Element): string | null => {
  if (isImageInput(el)) {
    return "image button";
  }

  const role = explicitRole(el);

  if (el.localName === "img") {
    if (el.hasAttribute("alt") || (role !== null && role !== "img")) {
      return null;
    }

    return "image";
  }

  return role === "img" ? `${el.localName} with role="img"` : null;
};

const check = (el: Element): Finding | null => {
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
    if (imageInputNamed(el)) {
      return null;
    }

    return (el.getAttribute("value")?.trim() ?? "") === ""
      ? { data: { kind }, rule: "image-alt", tier: "certain" }
      : {
          data: { kind },
          reason: "some browsers name an image button from its value",
          rule: "image-alt",
          tier: "review",
        };
  }

  const { name, unsure } = accessibleName(el);

  if (name !== "") {
    return null;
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
    help: 'screen readers cannot describe an image without text. add alt, or alt="" when it is decoration.',
    id: "image-alt",
    label: "image alt",
    level: "a",
    title: "image has no text alternative",
    wcag: "1.1.1",
  },
  scope: "element",
  value,
};

export { imageAlt };
