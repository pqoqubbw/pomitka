import { parseColor, toOklch } from "../core/color";
import { DOC } from "../core/doc";
import { describe, isUnexposed, STYLE_VISIBLE, textOf } from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  domIdOf,
  matchesOf,
  nextSiblingOf,
  parentOf,
} from "../core/el";
import { BORDER_SIDES } from "../core/keywords";
import { code, note } from "../core/sheet";
import { SNIPPET_LENGTH } from "../core/text";
import { onAction } from "../live/action";
import type { Action, ActionStart } from "../live/action";
import { settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Marks = Map<Element, Set<string>>;

type Attempt = {
  id: number;
  form: HTMLFormElement;
  fields: Element[];
  marks: Marks;
  invalid: Event[];
};

type Kind = { headline: string; value: string; wcag: string };

const RULE_ID = "error-identification";

const COLOR: Kind = {
  headline: "only a color marks the error",
  value: "color only",
  wcag: "1.4.1",
};

const KINDS: Record<string, Kind | undefined> = {
  color: COLOR,
  icon: {
    headline: "only an icon marks the error",
    value: "icon only",
    wcag: "3.3.1",
  },
  unlinked: {
    headline: "error message isn't tied to its field",
    value: "message not linked",
    wcag: "1.3.1",
  },
};
const MAX_FIELDS = 60;
const MAX_TEXT = 200;
const SPACE = /\s+/u;

const FIELDS =
  'input:not([type="hidden" i], [type="submit" i], [type="button" i], [type="reset" i], [type="image" i]), select, textarea, [role~="textbox"], [role~="combobox"]';

const SUBMITS =
  'button:not([type]), button[type="submit" i], input[type="submit" i], input[type="image" i]';

const LIVE =
  '[aria-live]:not([aria-live="off" i]), [role~="status"], [role~="alert"], [role~="log"], output';

const ICON = 'svg, img, [role~="img"], i';

const COLOR_TOKEN =
  /(?:rgba?|hsla?|color|oklch|oklab|lab|lch|hwb)\([^)]*\)|#[\da-f]{3,8}\b/giu;

const RED_MIN_ALPHA = 0.5;
const RED_MIN_CHROMA = 0.09;
const RED_MIN_LIGHTNESS = 0.35;
const RED_MAX_LIGHTNESS = 0.85;
const RED_HUE_FROM = 340;
const RED_HUE_TO = 45;

const isReddish = (value: string): boolean => {
  const parsed = parseColor(value);

  if (!parsed || parsed.rgba.a < RED_MIN_ALPHA) {
    return false;
  }

  const { l, c, h } = toOklch(parsed.rgba);

  return (
    c >= RED_MIN_CHROMA &&
    l >= RED_MIN_LIGHTNESS &&
    l <= RED_MAX_LIGHTNESS &&
    (h <= RED_HUE_TO || h >= RED_HUE_FROM)
  );
};

const channelsOf = (el: Element, text: boolean): Set<string> => {
  const style = getComputedStyle(el);
  const found = new Set<string>();

  for (const side of BORDER_SIDES) {
    const width = style.getPropertyValue(`border-${side.toLowerCase()}-width`);
    const kind = style.getPropertyValue(`border-${side.toLowerCase()}-style`);

    if (
      width !== "0px" &&
      kind !== "none" &&
      kind !== "hidden" &&
      isReddish(style.getPropertyValue(`border-${side.toLowerCase()}-color`))
    ) {
      found.add("border");
    }
  }

  if (
    style.outlineStyle !== "none" &&
    style.outlineWidth !== "0px" &&
    isReddish(style.outlineColor)
  ) {
    found.add("outline");
  }

  if ((style.boxShadow.match(COLOR_TOKEN) ?? []).some(isReddish)) {
    found.add("shadow");
  }

  if (text && isReddish(style.color)) {
    found.add("text");
  }

  return found;
};

const fieldsIn = (root: ParentNode): Element[] => [
  ...root.querySelectorAll(FIELDS),
];

const groupOf = (field: Element, form: Element): Element => {
  let group = field;

  for (
    let node = parentOf(field);
    node && node !== form && fieldsIn(node).length === 1;
    node = parentOf(node)
  ) {
    group = node;
  }

  return group;
};

const areaOf = (field: Element, form: Element): Element[] => {
  const group = groupOf(field, form);

  if (group !== field) {
    return [group];
  }

  const area: Element[] = [];

  for (
    let node = nextSiblingOf(field);
    node && fieldsIn(node).length === 0 && !matchesOf(node, SUBMITS);
    node = nextSiblingOf(node)
  ) {
    area.push(node);
  }

  return area;
};

const labelsOf = (field: Element): Element[] =>
  field instanceof HTMLInputElement ||
  field instanceof HTMLSelectElement ||
  field instanceof HTMLTextAreaElement
    ? [...(field.labels ?? [])]
    : [];

const wrapperOf = (field: Element): Element | null => {
  const parent = parentOf(field);

  return parent && fieldsIn(parent).length === 1 ? parent : null;
};

const partsOf = (field: Element): [Element, boolean][] => {
  const wrapper = wrapperOf(field);

  return [
    [field, false],
    ...(wrapper ? [[wrapper, false] as [Element, boolean]] : []),
    ...labelsOf(field).map((label): [Element, boolean] => [label, true]),
  ];
};

const marksOf = (fields: readonly Element[]): Marks => {
  const marks: Marks = new Map();

  for (const field of fields) {
    for (const [part, text] of partsOf(field)) {
      if (!marks.has(part)) {
        marks.set(part, channelsOf(part, text));
      }
    }
  }

  return marks;
};

const became = (field: Element, before: Marks): boolean =>
  partsOf(field).some(([part, text]) => {
    const was = before.get(part);

    return (
      was !== undefined &&
      [...channelsOf(part, text)].some((channel) => !was.has(channel))
    );
  });

const hasText = (el: Element): boolean => {
  if (!el.isConnected || !checkVisibilityOf(el, STYLE_VISIBLE)) {
    return false;
  }

  const text = (el.textContent ?? "").trim();

  return text.length > 0 && text.length <= MAX_TEXT * 4;
};

const isNamedIcon = (el: Element): boolean =>
  [el, ...el.querySelectorAll("[aria-label], [alt], title")].some(
    (node) =>
      (
        attrOf(node, "aria-label") ??
        attrOf(node, "alt") ??
        node.textContent ??
        ""
      ).trim() !== ""
  );

const ids = (value: string | null): string[] =>
  (value ?? "").trim().split(SPACE).filter(Boolean);

const describedText = (field: Element, ctx: LiveContext): boolean =>
  [
    ...ids(attrOf(field, "aria-describedby")),
    ...ids(attrOf(field, "aria-errormessage")),
  ].some((id) => {
    const target = ctx.byId(field, id);

    return target !== null && hasText(target);
  });

const isWired = (el: Element, doc: Document): boolean =>
  [el, ...el.querySelectorAll("[id]")].some(
    (node) =>
      domIdOf(node) !== "" &&
      DOC.querySelector(
        doc,
        `[aria-describedby~="${CSS.escape(domIdOf(node))}"], [aria-errormessage~="${CSS.escape(domIdOf(node))}"], [aria-labelledby~="${CSS.escape(domIdOf(node))}"]`
      ) !== null
  );

const fresh = (action: Action): Element[] => {
  const list = [...action.added, ...action.texts];

  for (const [el, changed] of action.attributes) {
    if (changed.has("hidden") || changed.has("style") || changed.has("class")) {
      list.push(el);
    }
  }

  return list;
};

const isUserInvalid = (field: Element): boolean => {
  try {
    return matchesOf(field, ":user-invalid");
  } catch {
    return false;
  }
};

const startOf = (start: ActionStart): Attempt | null => {
  const { type, key, target } = start.cause;

  if (!target) {
    return null;
  }

  let form: HTMLFormElement | null = null;

  if (type === "pointerdown") {
    const button = closestOf(target, SUBMITS);

    form =
      button instanceof HTMLButtonElement || button instanceof HTMLInputElement
        ? button.form
        : null;
  } else if (
    type === "keydown" &&
    key === "Enter" &&
    target instanceof HTMLInputElement
  ) {
    ({ form } = target);
  }

  if (!form) {
    return null;
  }

  const fields = fieldsIn(form).slice(0, MAX_FIELDS);

  return {
    fields,
    form,
    id: start.id,
    invalid: [],
    marks: marksOf(fields),
  };
};

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new Map<Element, string>();
  let attempt: Attempt | null = null;

  const clear = (form: Element): void => {
    for (const [el] of reported) {
      if (!el.isConnected || form.contains(el)) {
        ctx.report(el, RULE_ID, null);
        reported.delete(el);
      }
    }
  };

  const report = (field: Element, kind: string, text: string): void => {
    reported.set(field, kind);

    ctx.report(field, RULE_ID, {
      data: { element: describe(field), kind, text },
      level: "a",
      reason:
        kind === "unlinked"
          ? "an error message appeared next to the field, but the field does not point to it"
          : "the field was marked as wrong after sending, but no text says what is wrong",
      rule: RULE_ID,
      tier: "review",
      wcag: KINDS[kind]?.wcag ?? "3.3.1",
    });
  };

  const judgeField = (
    field: Element,
    tried: Attempt,
    action: Action,
    news: readonly Element[],
    anyText: boolean
  ): void => {
    const active = DOC.activeElement(ctx.doc);

    if (
      !field.isConnected ||
      (field === active && field !== action.focusBefore) ||
      !checkVisibilityOf(field, STYLE_VISIBLE) ||
      isUnexposed(field) ||
      attrOf(field, "aria-invalid")?.trim().toLowerCase() === "true" ||
      tried.invalid.some((event) => event.target === field) ||
      isUserInvalid(field) ||
      describedText(field, ctx) ||
      labelsOf(field).some((label) =>
        news.some((el) => label.contains(el) || el.contains(label))
      )
    ) {
      return;
    }

    const marked = became(field, tried.marks);
    const area = areaOf(field, tried.form);
    const near = news.filter(
      (el) =>
        area.some((node) => node.contains(el)) &&
        !el.contains(field) &&
        fieldsIn(el).length === 0
    );
    const texts = near.filter(hasText);

    if (texts.length > 0) {
      const loose = texts.filter(
        (el) => closestOf(el, LIVE) === null && !isWired(el, ctx.doc)
      );
      const red = loose.find(
        (el) => marked || channelsOf(el, true).has("text")
      );

      if (red && loose.length === texts.length) {
        report(field, "unlinked", textOf(red, SNIPPET_LENGTH));
      }

      return;
    }

    if (anyText) {
      return;
    }

    const icons = near.filter(
      (el) => matchesOf(el, ICON) || el.querySelector(ICON) !== null
    );

    if (icons.some(isNamedIcon)) {
      return;
    }

    if (icons.length > 0) {
      report(field, "icon", "");
    } else if (marked && action.cause.target !== null) {
      report(field, "color", "");
    }
  };

  const judge = ctx.guard(
    async (tried: Attempt, action: Action): Promise<void> => {
      await settle([...tried.marks.keys()]);

      if (tried.invalid.some((event) => !event.defaultPrevented)) {
        return;
      }

      const { target } = action.cause;
      const news = fresh(action).filter(
        (el) =>
          !ctx.isOwn(el) &&
          (target === null || closestOf(target, SUBMITS)?.contains(el) !== true)
      );
      const anyText = news.some(
        (el) => hasText(el) && fieldsIn(el).length === 0
      );

      clear(tried.form);

      for (const field of tried.fields) {
        judgeField(field, tried, action, news, anyText);
      }
    }
  );

  const onInvalid = ctx.guard((event: Event): void => {
    if (attempt && event.isTrusted && event.target instanceof Element) {
      attempt.invalid.push(event);
    }
  });

  ctx.win.addEventListener("invalid", onInvalid, true);

  const stop = onAction(ctx.win, {
    begin: ctx.guard((start: ActionStart): void => {
      attempt = startOf(start);
    }),
    end: ctx.guard((action: Action): void => {
      const tried = attempt;

      attempt = null;

      if (!tried || tried.id !== action.id || action.noisy || action.routed) {
        return;
      }

      judge(tried, action);
    }),
    isOwn: ctx.isOwn,
  });

  return () => {
    stop();
    ctx.win.removeEventListener("invalid", onInvalid, true);
  };
};

const kindOf = (issue: Issue): Kind => KINDS[String(issue.data?.kind)] ?? COLOR;

const headline = (issue: Issue): string => kindOf(issue).headline;

const value = (issue: Issue): string => kindOf(issue).value;

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "unlinked"
    ? {
        code: '<input aria-invalid="true" aria-describedby="email-error">\n<p id="email-error">enter an email address</p>',
        text: "give the message an id and point the field to it with aria-describedby, and set aria-invalid on the field",
      }
    : {
        code: '<input aria-invalid="true" aria-describedby="email-error">\n<p id="email-error">enter an email address</p>',
        text: "show a text message next to the field that says what is wrong, link it with aria-describedby and set aria-invalid",
      };

const card = (issue: Issue): CardCopy => {
  const id = `${domIdOf(issue.el) === "" ? "field" : domIdOf(issue.el)}-error`;
  const linked = [
    code("+", `aria-describedby="${id}"`),
    code("+", `<p id="${id}">…</p>`),
  ];

  if (issue.data?.kind === "unlinked") {
    return {
      line: "Linked so it's read on focus",
      sheet: [code("+", 'aria-invalid="true"'), ...linked],
    };
  }

  return issue.data?.kind === "icon"
    ? {
        line: "Added text that names the error",
        sheet: [...linked, note("or give the icon a text name")],
      }
    : {
        line: "Added text that says what is wrong",
        sheet: [...linked, note("keep the color, add the words")],
      };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.element)],
    ["after sending", value(issue)],
    [
      "message",
      String(issue.data?.text ?? "") === "" ? "none" : String(issue.data?.text),
    ],
  ],
});

const errorIdentification: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Error text?",
    family: "forms",
    help: "when a form finds a mistake, people need to read which field is wrong and why. a red border alone is invisible to screen readers and to many people with color blindness.",
    id: RULE_ID,
    input: true,
    label: "error without text",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "form error has no linked text",
    wcag: "3.3.1",
  },
  scope: "live",
  value,
  watch,
};

export { errorIdentification };
