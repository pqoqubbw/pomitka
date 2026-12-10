import { DOC } from "../core/doc";
import { describe, isRendered } from "../core/dom";
import { attrOf, closestOf, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import { countInput, nextFrame, wait } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
  Tier,
} from "../types";

type Verdict = { tier: Tier; reason?: string; split: boolean };

const RULE_ID = "paste-blocked";
const AFTER_MS = 100;
const SPLIT_BOXES = 4;
const TOKENS = /\s+/u;
const NEWLINES = /[\r\n]+/gu;

const OTHER_WAY =
  /passkey|security key|webauthn|magic link|email me a (?:sign[- ]in )?link|sign[- ]in link|(?:continue|sign[- ]?in|log[- ]?in) with \w|single sign[- ]on|\bsso\b/iu;

const SPLIT_TYPES = new Set(["", "text", "tel", "number", "password"]);

const USERNAME_TOKENS = new Set(["username", "email"]);

const SIGN_UP =
  "this form creates or changes a password, and 3.3.8 does not cover creating an account";

const PASSKEY_REASON =
  "the page offers a passkey, a sign-in link or another account, which may be the other way in";

const UNCLEAR = "could not tell whether this field logs people in to this site";

const OTP_REASON = "paste was blocked in a one-time code field";

const SPLIT_REASON =
  "the pasted code filled only one box of a split code field";

const HEDGE = "fine if it isn't for signing in";

const HEDGES: Readonly<Record<string, string>> = {
  [PASSKEY_REASON]: "fine if that other way also signs in",
  [SIGN_UP]: "fine if it sets a new password",
};

const tokensOf = (el: Element): string[] =>
  (attrOf(el, "autocomplete") ?? "")
    .trim()
    .toLowerCase()
    .split(TOKENS)
    .filter((token) => token !== "");

const scopeOf = (el: HTMLInputElement): ParentNode =>
  el.form ?? closestOf(el, "form") ?? el.ownerDocument;

const inputsIn = (scope: ParentNode): HTMLInputElement[] =>
  [...scope.querySelectorAll("input")].filter((input) => isRendered(input));

const WAY_CONTROLS =
  'button, a, [role="button"], input[type="button"], input[type="submit"]';

const labelOfControl = (control: Element): string =>
  control instanceof HTMLInputElement
    ? control.value
    : (control.textContent ?? "");

const offersOtherWay = (
  el: HTMLInputElement,
  scope: ParentNode,
  inputs: HTMLInputElement[]
): boolean =>
  inputs.some((input) => tokensOf(input).includes("webauthn")) ||
  [
    ...scope.querySelectorAll(WAY_CONTROLS),
    ...[...el.ownerDocument.querySelectorAll(WAY_CONTROLS)].filter(
      (control) => closestOf(control, "form") === null
    ),
  ].some((control) => OTHER_WAY.test(labelOfControl(control)));

const splitGroup = (el: HTMLInputElement): HTMLInputElement[] => {
  if (el.maxLength !== 1) {
    return [];
  }

  const scope =
    closestOf(el, "fieldset, form") ?? parentOf(el)?.parentElement ?? null;
  const group = scope
    ? inputsIn(scope).filter(
        (input) => input.maxLength === 1 && SPLIT_TYPES.has(input.type)
      )
    : [];

  return group.length >= SPLIT_BOXES ? group : [];
};

const hasUsername = (inputs: HTMLInputElement[]): boolean =>
  inputs.some(
    (input) =>
      input.type === "email" ||
      tokensOf(input).some((token) => USERNAME_TOKENS.has(token))
  );

const classify = (el: HTMLInputElement): Verdict | null => {
  if (splitGroup(el).length > 0) {
    return { reason: SPLIT_REASON, split: true, tier: "review" };
  }

  const tokens = tokensOf(el);
  const scope = scopeOf(el);
  const inputs = inputsIn(scope);

  if (el.type !== "password") {
    return tokens.includes("one-time-code")
      ? { reason: OTP_REASON, split: false, tier: "review" }
      : null;
  }

  if (inputs.some((input) => tokensOf(input).includes("new-password"))) {
    return { reason: SIGN_UP, split: false, tier: "review" };
  }

  if (offersOtherWay(el, scope, inputs)) {
    return { reason: PASSKEY_REASON, split: false, tier: "review" };
  }

  if (tokens.includes("current-password")) {
    return { split: false, tier: "certain" };
  }

  const alone =
    el.form !== null &&
    inputs.filter((input) => input.type === "password").length === 1 &&
    (tokens.length === 0 || (tokens.length === 1 && tokens[0] === "on")) &&
    hasUsername(inputs);

  return alone
    ? { split: false, tier: "certain" }
    : { reason: UNCLEAR, split: false, tier: "review" };
};

const valuesOf = (inputs: readonly HTMLInputElement[]): string[] =>
  inputs.map((input) => input.value);

const findings = (
  el: HTMLInputElement,
  verdict: Verdict,
  aaa: boolean
): Finding[] =>
  [
    { level: "aa" as const, wcag: "3.3.8" },
    ...(aaa ? [{ level: "aaa" as const, wcag: "3.3.9" }] : []),
  ].map((item) => ({
    data: {
      attribute: item.wcag,
      element: describe(el),
      split: verdict.split ? "yes" : "no",
    },
    level: item.level,
    rule: RULE_ID,
    tier: verdict.tier,
    wcag: item.wcag,
    ...(verdict.reason === undefined ? {} : { reason: verdict.reason }),
  }));

const watch = (ctx: LiveContext): (() => void) => {
  const input = countInput();

  const judge = ctx.guard(
    async (
      el: HTMLInputElement,
      verdict: Verdict,
      text: string
    ): Promise<void> => {
      const group = verdict.split ? splitGroup(el) : [];
      const others = inputsIn(scopeOf(el)).filter((other) => other !== el);
      const groupBefore = valuesOf(group);
      const othersBefore = valuesOf(others);
      const before = el.value;
      const seen = input.count();

      await nextFrame();
      await nextFrame();
      await wait(AFTER_MS);

      if (input.count() !== seen || !el.isConnected) {
        return;
      }

      if (verdict.split) {
        const spread = group.some(
          (box, index) => box !== el && box.value !== groupBefore[index]
        );

        if (text.length > 1 && !spread) {
          for (const finding of findings(el, verdict, ctx.target === "aaa")) {
            ctx.report(el, RULE_ID, finding);
          }
        }

        return;
      }

      const elsewhere = others.some(
        (other, index) =>
          other.value !== othersBefore[index] && other.value.includes(text)
      );
      const blocked = el.value === before || el.value === "";

      if (blocked && !elsewhere) {
        for (const finding of findings(el, verdict, ctx.target === "aaa")) {
          ctx.report(el, RULE_ID, finding);
        }
      }
    }
  );

  const onPaste = ctx.guard((event: ClipboardEvent): void => {
    const [el] = event.composedPath();

    if (
      !event.isTrusted ||
      !(el instanceof HTMLInputElement) ||
      ctx.isOwn(el) ||
      el.readOnly ||
      el.disabled
    ) {
      return;
    }

    const verdict = classify(el);
    const text = (event.clipboardData?.getData("text/plain") ?? "").replaceAll(
      NEWLINES,
      ""
    );

    if (verdict === null || text === "") {
      return;
    }

    const start = el.selectionStart ?? el.value.length;
    const selected = el.value.slice(start, el.selectionEnd ?? start);
    const room =
      el.maxLength < 0
        ? text.length
        : el.maxLength - (el.value.length - selected.length);
    const fits = text.slice(0, Math.max(0, room));

    if (verdict.split) {
      judge(el, verdict, text);
    } else if (fits !== "" && fits !== selected) {
      judge(el, verdict, fits);
    }
  });

  DOC.addEventListener(ctx.doc, "paste", onPaste, true);

  return () => {
    input.stop();
    DOC.removeEventListener(ctx.doc, "paste", onPaste, true);
  };
};

const isSplit = (issue: Issue): boolean => issue.data?.split === "yes";

const headline = (issue: Issue): string =>
  isSplit(issue) ? "pasting a code fills only one box" : "paste is blocked";

const card = (issue: Issue): CardCopy =>
  isSplit(issue)
    ? {
        line: "Spread the code over all boxes",
        sheet: [
          note("or use one input with"),
          code("+", 'autocomplete="one-time-code"'),
        ],
      }
    : {
        line: "A real paste left it unchanged",
        sheet: [
          note("remove the handler blocking it"),
          ...(issue.tier === "review"
            ? [note(HEDGES[issue.reason ?? ""] ?? HEDGE)]
            : []),
        ],
      };

const value = (issue: Issue): string =>
  isSplit(issue) ? "one box" : "paste blocked";

const fix = (issue: Issue): Fix =>
  isSplit(issue)
    ? {
        text: 'when a code is pasted into the first box, spread its characters over all boxes, or use one input with autocomplete="one-time-code"',
      }
    : {
        text: "remove the paste or beforeinput handler that blocks pasting",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.element)],
    [
      "after a real paste",
      isSplit(issue) ? "one box filled" : "value unchanged",
    ],
  ],
});

const pasteBlocked: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Paste?",
    family: "forms",
    help: "logging in must not depend on remembering or retyping a password. blocking paste breaks password managers and copied codes.",
    id: RULE_ID,
    label: "paste blocked",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "paste is blocked in a login field",
    wcag: "3.3.8",
  },
  scope: "live",
  value,
  watch,
};

export { AFTER_MS, pasteBlocked };
