import { describe } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

type Conflict = { aria: string; native: string };

const RULE_ID = "aria-conflict";

const INTEGER = /^[-+]?\d+$/u;

const FIELDS = new Set(["input", "select", "textarea"]);

const CHECKABLE = new Set(["checkbox", "radio"]);

const RANGE_TYPES = new Set([
  "date",
  "datetime-local",
  "month",
  "number",
  "range",
  "time",
  "week",
]);

const READONLY_TYPES = new Set([
  "date",
  "datetime-local",
  "email",
  "month",
  "number",
  "password",
  "search",
  "tel",
  "text",
  "time",
  "url",
  "week",
]);

const DISABLEABLE = new Set([
  "button",
  "fieldset",
  "input",
  "optgroup",
  "option",
  "select",
  "textarea",
]);

const HTML_NS = "http://www.w3.org/1999/xhtml";

const isFormAssociated = (el: Element): boolean => {
  if (!el.localName.includes("-")) {
    return false;
  }

  const definition = globalThis.customElements?.get(el.localName);

  return (
    definition !== undefined &&
    Reflect.get(definition, "formAssociated") === true
  );
};

const supportsDisabled = (el: Element): boolean =>
  el.namespaceURI === HTML_NS &&
  (DISABLEABLE.has(el.localName) || isFormAssociated(el));

const untilFound = (el: Element): boolean =>
  el.namespaceURI === HTML_NS &&
  attrOf(el, "hidden")?.toLowerCase() === "until-found";

const typeOf = (el: Element): string =>
  el.localName === "input"
    ? (attrOf(el, "type") ?? "text").trim().toLowerCase() || "text"
    : el.localName;

const isFalse = (el: Element, attribute: string): boolean =>
  (attrOf(el, attribute)?.trim().toLowerCase() ?? "") === "false";

const spanDiffers = (el: Element, attribute: string): boolean => {
  const aria = attrOf(el, `aria-${attribute}`);
  const native = attrOf(el, attribute);

  return (
    aria !== null &&
    native !== null &&
    (el.localName === "td" || el.localName === "th") &&
    INTEGER.test(aria.trim()) &&
    INTEGER.test(native.trim()) &&
    Math.trunc(Number(aria)) !== Math.trunc(Number(native))
  );
};

const stateConflicts = (el: Element): Conflict[] => {
  const out: Conflict[] = [];
  const field = FIELDS.has(el.localName);
  const type = typeOf(el);

  if (
    hasAttrOf(el, "disabled") &&
    supportsDisabled(el) &&
    isFalse(el, "aria-disabled")
  ) {
    out.push({ aria: 'aria-disabled="false"', native: "disabled" });
  }

  if (field && hasAttrOf(el, "required") && isFalse(el, "aria-required")) {
    out.push({ aria: 'aria-required="false"', native: "required" });
  }

  if (
    (el.localName === "textarea" || READONLY_TYPES.has(type)) &&
    hasAttrOf(el, "readonly") &&
    isFalse(el, "aria-readonly")
  ) {
    out.push({ aria: 'aria-readonly="false"', native: "readonly" });
  }

  if (
    (el.localName === "textarea" || el.localName === "input") &&
    hasAttrOf(el, "placeholder") &&
    hasAttrOf(el, "aria-placeholder")
  ) {
    out.push({ aria: "aria-placeholder", native: "placeholder" });
  }

  if (
    el.localName === "input" &&
    CHECKABLE.has(type) &&
    hasAttrOf(el, "aria-checked")
  ) {
    out.push({ aria: "aria-checked", native: `type="${type}"` });
  }

  return out;
};

const valueConflicts = (el: Element): Conflict[] => {
  const out: Conflict[] = [];
  const type = typeOf(el);

  if (
    untilFound(el) &&
    attrOf(el, "aria-hidden")?.trim().toLowerCase() === "true"
  ) {
    out.push({ aria: 'aria-hidden="true"', native: 'hidden="until-found"' });
  }

  if (el.localName === "input" && RANGE_TYPES.has(type)) {
    for (const bound of ["min", "max"]) {
      if (hasAttrOf(el, bound) && hasAttrOf(el, `aria-value${bound}`)) {
        out.push({ aria: `aria-value${bound}`, native: bound });
      }
    }
  }

  for (const span of ["colspan", "rowspan"]) {
    if (spanDiffers(el, span)) {
      out.push({ aria: `aria-${span}`, native: span });
    }
  }

  return out;
};

const check = (el: Element): Finding[] | null => {
  const found = [...stateConflicts(el), ...valueConflicts(el)];

  return found.length === 0
    ? null
    : found.map((conflict) => ({
        data: { aria: conflict.aria, native: conflict.native },
        rule: RULE_ID,
        tier: "certain" as const,
      }));
};

const CLASHES: Record<string, string> = {
  colspan: "Browsers use the cell's own colspan",
  disabled: "The control stays disabled anyway",
  'hidden="until-found"': "Find in page can still reveal it",
  readonly: "The field stays read-only anyway",
  required: "The field stays mandatory anyway",
  rowspan: "Browsers use the cell's own rowspan",
};

const NATIVE_TYPE = /^type="(?<type>[^"]+)"$/u;

const nameOf = (issue: Issue): string =>
  String(issue.data?.aria).split("=")[0] ?? "";

const nativeOf = (issue: Issue): string => String(issue.data?.native);

const typeIn = (native: string): string | undefined =>
  NATIVE_TYPE.exec(native)?.groups?.type;

const headline = (issue: Issue): string => {
  const name = nameOf(issue);
  const native = nativeOf(issue);
  const type = typeIn(native);

  if (CLASHES[native] !== undefined) {
    return `${name} clashes with ${native.split("=")[0]}`;
  }

  return `${name} on a native ${type ?? native}`;
};

const card = (issue: Issue): CardCopy => {
  const name = nameOf(issue);
  const native = nativeOf(issue);
  const own = typeIn(native) === undefined ? native : "state";

  return {
    line: CLASHES[native] ?? `Browsers use the input's own ${own}`,
    sheet: [
      {
        kind: "code",
        sign: "",
        text: `${name}="${attrOf(issue.el, name) ?? ""}"`,
      },
    ],
  };
};

const value = (): string => "native conflict";

const fix = (issue: Issue): Fix => ({
  text: `remove ${String(issue.data?.aria)}, the browser uses ${String(issue.data?.native)} instead`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["native", String(issue.data?.native)],
    ["aria", String(issue.data?.aria)],
    ["where", describe(issue.el)],
  ],
});

const ariaConflict: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attributes: true },
    help: "browsers ignore aria that repeats a native attribute with a different value, so the two must not disagree.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria",
    level: "a",
    local: true,
    shadow: true,
    source: "ARIA in HTML",
    tier: "certain",
    title: "ARIA attribute conflicts with a native attribute",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaConflict };
