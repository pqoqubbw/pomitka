import { ATTRS, isValidValue } from "../core/aria";
import type { AttrSpec } from "../core/aria";
import { describe } from "../core/dom";
import { attrOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

const RULE_ID = "aria-value";

const TRUTHY_FALLBACK = new Set(["aria-current", "aria-invalid"]);

const DEFAULTS: Record<string, string> = {
  "aria-busy": "false",
  "aria-checked": "false",
  "aria-current": "page",
  "aria-expanded": "false",
  "aria-haspopup": "menu",
  "aria-hidden": "true",
  "aria-invalid": "true",
  "aria-live": "polite",
  "aria-orientation": "horizontal",
  "aria-pressed": "false",
  "aria-selected": "false",
};

const check = (el: Element): Finding[] | null => {
  let out: Finding[] | null = null;

  for (const attribute of el.getAttributeNames()) {
    const spec = ATTRS[attribute];
    const raw = spec ? (attrOf(el, attribute) ?? "") : "";

    if (spec && !isValidValue(spec, raw)) {
      const data = { attribute, value: raw };

      out ??= [];

      out.push(
        TRUTHY_FALLBACK.has(attribute)
          ? {
              data,
              reason: "assistive tech reads an unknown value as true",
              rule: RULE_ID,
              tier: "review",
            }
          : { data, rule: RULE_ID, tier: "certain" }
      );
    }
  }

  return out;
};

const READ_AS: Record<string, string> = {
  "aria-busy": "not busy",
  "aria-checked": "not checkable",
  "aria-current": "the current item",
  "aria-expanded": "not expandable",
  "aria-invalid": "invalid",
  "aria-pressed": "not a toggle",
  "aria-selected": "not selectable",
};

const NOTES: Record<string, string> = {
  "aria-busy": 'or "true" while it loads',
};

const headline = (issue: Issue): string =>
  `invalid ${issue.data?.attribute} value`;

const value = (): string => "invalid value";

const fallback = (spec: AttrSpec | undefined): string => {
  if (spec?.values?.[0] !== undefined) {
    return spec.values[0];
  }

  if (spec?.type === "int" || spec?.type === "number") {
    return "0";
  }

  return "true";
};

const fix = (issue: Issue): Fix => {
  const attribute = String(issue.data?.attribute);

  return {
    code: `${attribute}="${DEFAULTS[attribute] ?? fallback(ATTRS[attribute])}"`,
    text: "use a value the spec allows",
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `${issue.data?.attribute}="${issue.data?.value}"`],
    ["where", describe(issue.el)],
  ],
});

const card = (issue: Issue): CardCopy => {
  const attribute = String(issue.data?.attribute);
  const read = READ_AS[attribute];
  const note = NOTES[attribute];
  const sheet: SheetRow[] = [
    {
      kind: "code",
      sign: "-",
      text: `${attribute}="${issue.data?.value}"`,
    },
    { kind: "code", sign: "+", text: fix(issue).code ?? "" },
  ];

  if (note !== undefined) {
    sheet.push({ kind: "note", text: note });
  }

  return {
    line:
      read === undefined
        ? "Browsers ignore the value"
        : `Browsers read it as ${read}`,
    sheet,
  };
};

const ariaValue: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA value?",
    family: "aria",
    gate: { attributes: true },
    help: "use one of the values the spec allows for this attribute.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria value",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "aria attribute has an invalid value",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaValue };
