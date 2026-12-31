import { describe, STYLE_VISIBLE } from "../core/dom";
import { attrOf, checkVisibilityOf, closestOf, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import { onAction } from "../live/action";
import type { Action } from "../live/action";
import { settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Fill = {
  ref: WeakRef<Element>;
  keys: string[];
  value: string;
  at: number;
  label: string;
};

const RULE_ID = "redundant-entry";
const MAX_FILLS = 40;
const MIN_VALUE = 2;
const MAX_UP = 4;

const TEXT_TYPES = new Set(["", "text", "email", "tel", "url"]);

const TYPED =
  'input:not([type]), input[type="text" i], input[type="email" i], input[type="tel" i], input[type="url" i], textarea';

const SECRET =
  /pass|pwd|\botp\b|one-time|captcha|confirm|verif|repeat|again|retype|re-?enter|\bpin\b|\bcvc\b|\bcvv\b|\bcsc\b|card|\bcc-|security|search|coupon|promo|voucher/iu;

const SECTION =
  /^(?:section-\S*|shipping|billing|home|work|mobile|fax|pager|webauthn)$/iu;

const PREFIX = /^(?:shipping|billing|delivery|invoice|ship|bill|recipient)/u;

const SAME =
  /\b(?:same|copy|identical|as above|use (?:my|the|this|shipping|billing|previous|saved|delivery))\b/iu;

const ADDRESS =
  /address|street|city|town|postal|postcode|zip|country|region|province/iu;

const CHOICES =
  'input[type="checkbox" i], input[type="radio" i], [role~="checkbox"], [role~="switch"], [role~="radio"], button, select, label';

const squash = (text: string): string =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

const labelOf = (field: Element): string => {
  const labels =
    field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement
      ? [...(field.labels ?? [])].map((label) => label.textContent ?? "")
      : [];

  return [attrOf(field, "aria-label") ?? "", ...labels].join(" ").trim();
};

const isTyped = (field: Element): boolean =>
  (field instanceof HTMLInputElement &&
    TEXT_TYPES.has(attrOf(field, "type")?.trim().toLowerCase() ?? "")) ||
  field instanceof HTMLTextAreaElement;

const keysOf = (field: Element): string[] | null => {
  const auto = (attrOf(field, "autocomplete") ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/u)
    .filter((token) => token !== "" && !SECTION.test(token));
  const token = auto.at(-1) ?? "";
  const name = attrOf(field, "name") ?? attrOf(field, "id") ?? "";
  const label = labelOf(field);

  if (
    !isTyped(field) ||
    SECRET.test(`${token} ${name} ${label}`) ||
    token === "off"
  ) {
    return null;
  }

  const keys = [
    token !== "" && token !== "on" ? `a:${token}` : "",
    name === "" ? "" : `n:${squash(name).replace(PREFIX, "")}`,
    label === "" ? "" : `l:${squash(label).replace(PREFIX, "")}`,
  ];

  return keys.filter((key) => key.length > MIN_VALUE + 1);
};

const isGone = (fill: Fill): boolean => {
  const el = fill.ref.deref();

  return el?.isConnected !== true || !checkVisibilityOf(el, STYLE_VISIBLE);
};

const valueOf = (field: Element): string =>
  field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement
    ? field.value.trim()
    : "";

const fieldsOf = (action: Action): Element[] => {
  const roots = [
    ...action.added,
    ...[...action.attributes.keys()].filter((el) => {
      const changed = action.attributes.get(el);

      return (
        changed?.has("hidden") === true ||
        changed?.has("style") === true ||
        changed?.has("class") === true
      );
    }),
  ];
  const found = new Set<Element>();

  for (const root of roots) {
    if (root.matches(TYPED)) {
      found.add(root);
    }

    for (const field of root.querySelectorAll(TYPED)) {
      found.add(field);
    }
  }

  return [...found];
};

const stepOf = (field: Element): Element => {
  const form = closestOf(field, "form, fieldset");

  if (form) {
    return form;
  }

  let node: Element = field;

  for (let up = 0; up < MAX_UP; up += 1) {
    const parent = parentOf(node);

    if (!parent || parent.localName === "body") {
      break;
    }

    node = parent;
  }

  return node;
};

const offersReuse = (step: Element, value: string): boolean => {
  const lower = value.toLowerCase();

  if ((step.textContent ?? "").toLowerCase().includes(lower)) {
    return true;
  }

  return [...step.querySelectorAll(CHOICES)].some((choice) =>
    SAME.test(
      `${attrOf(choice, "aria-label") ?? ""} ${labelOf(choice)} ${choice.textContent ?? ""}`
    )
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const fills: Fill[] = [];
  const reported = new WeakSet<Element>();

  const onInput = ctx.guard((event: Event): void => {
    const [field] = event.composedPath();

    if (!event.isTrusted || !(field instanceof Element) || ctx.isOwn(field)) {
      return;
    }

    const keys = keysOf(field);
    const value = valueOf(field);

    if (!keys || keys.length === 0) {
      return;
    }

    const known = fills.find((fill) => fill.ref.deref() === field);

    if (known) {
      if (known.value !== value) {
        known.value = value;
        known.at = performance.now();
      }

      return;
    }

    fills.push({
      at: performance.now(),
      keys,
      label: labelOf(field) || (attrOf(field, "name") ?? ""),
      ref: new WeakRef(field),
      value,
    });

    if (fills.length > MAX_FILLS) {
      fills.shift();
    }
  });

  const judge = ctx.guard(async (action: Action): Promise<void> => {
    const fields = fieldsOf(action);

    if (fields.length === 0) {
      return;
    }

    await settle(fields);

    for (const field of fields) {
      const keys = keysOf(field);

      if (
        reported.has(field) ||
        !keys ||
        !field.isConnected ||
        !checkVisibilityOf(field, STYLE_VISIBLE) ||
        valueOf(field) !== "" ||
        (field instanceof HTMLInputElement && field.list !== null)
      ) {
        continue;
      }

      const earlier = fills.find(
        (fill) =>
          fill.at < action.started &&
          fill.value.length >= MIN_VALUE &&
          fill.ref.deref() !== field &&
          isGone(fill) &&
          fill.keys.some((key) => keys.includes(key))
      );

      if (!earlier || offersReuse(stepOf(field), earlier.value)) {
        continue;
      }

      reported.add(field);

      ctx.report(field, RULE_ID, {
        data: {
          ...(earlier.keys.some((key) => ADDRESS.test(key)) ||
          ADDRESS.test(earlier.label)
            ? { address: "yes" }
            : {}),
          element: describe(field),
          was: earlier.label,
        },
        reason:
          "the same information was typed in an earlier step of this form",
        rule: RULE_ID,
        tier: "review",
      });
    }
  });

  ctx.win.addEventListener("input", onInput, true);
  ctx.win.addEventListener("change", onInput, true);

  const stop = onAction(ctx.win, {
    end: ctx.guard((action: Action): void => {
      if (!action.noisy && fills.length > 0) {
        judge(action);
      }
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    ctx.win.removeEventListener("input", onInput, true);
    ctx.win.removeEventListener("change", onInput, true);
  };
};

const LEADING_CAPITAL = /^\p{Lu}(?=\p{Ll})/u;

const headline = (): string => "asks again for data already entered";

const isAddress = (issue: Issue): boolean => issue.data?.address === "yes";

const card = (issue: Issue): CardCopy => ({
  line: `Typed as “${String(issue.data?.was).replace(LEADING_CAPITAL, (letter) => letter.toLowerCase())}” earlier`,
  sheet: isAddress(issue)
    ? [
        code("+", "<label>"),
        code("+", '  <input type="checkbox">'),
        code("+", "  Same as shipping"),
        code("+", "</label>"),
        note("or prefill the field"),
      ]
    : [code("+", 'value="…"'), note("prefill it with the earlier answer")],
});

const value = (): string => "asked again";

const fix = (issue: Issue): Fix =>
  isAddress(issue)
    ? {
        code: '<label><input type="checkbox"> Billing address is the same as shipping</label>',
        text: 'prefill the field, or offer the earlier answer, like a "Same as shipping" checkbox',
      }
    : {
        text: "prefill the field with the answer given earlier, or let people pick it instead of typing it again",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.element)],
    ["already entered as", String(issue.data?.was)],
    ["reuse option", "none found"],
  ],
});

const redundantEntry: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Asked again?",
    family: "forms",
    help: "a multi-step form should not make people type the same thing twice. fill it in for them, or let them pick what they entered before.",
    id: RULE_ID,
    input: true,
    label: "asked again",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "form asks again for information already entered",
    wcag: "3.3.7",
  },
  scope: "live",
  value,
  watch,
};

export { redundantEntry };
