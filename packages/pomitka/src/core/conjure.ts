import { attrOf } from "./el";
import { byIdIn, rootOf } from "./ids";

const FILTER_REF = /url\((?<ref>[^)]*)\)/gu;

const LOCAL_REF = /^["']?#(?<id>[^"']+)["']?$/u;

const FROM_CONTENT: ReadonlySet<string> = new Set([
  "feBlend",
  "feDisplacementMap",
  "feDropShadow",
  "feGaussianBlur",
  "feMerge",
  "feMorphology",
  "feOffset",
]);

const PAINT_INPUT = /^(?:Fill|Stroke)Paint$/u;

const ALPHA_SHIFT = 19;

const quietStep = (step: Element): boolean => {
  if (PAINT_INPUT.test(attrOf(step, "in") ?? "")) {
    return false;
  }

  if (step.localName === "feComposite") {
    return (
      attrOf(step, "operator") !== "arithmetic" ||
      Number(attrOf(step, "k4") ?? 0) <= 0
    );
  }

  if (step.localName === "feColorMatrix") {
    const values = (attrOf(step, "values") ?? "").trim().split(/[\s,]+/u);

    return (
      (attrOf(step, "type") ?? "matrix") !== "matrix" ||
      Number(values[ALPHA_SHIFT] ?? 0) <= 0
    );
  }

  return FROM_CONTENT.has(step.localName);
};

const conjures = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.filter.includes("url(") &&
  [...style.filter.matchAll(FILTER_REF)].some(({ groups }) => {
    const id = LOCAL_REF.exec(groups?.ref ?? "")?.groups?.id;
    const root = rootOf(el);
    const filter = id === undefined || root === null ? null : byIdIn(root, id);

    return (
      filter === null ||
      attrOf(filter, "href") !== null ||
      ![...filter.children].every(quietStep)
    );
  });

export { conjures };
