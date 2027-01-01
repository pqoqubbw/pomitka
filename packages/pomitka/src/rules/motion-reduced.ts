import { hasPrefix } from "../core/affix";
import {
  conditionsHold,
  cssIndexOf,
  documentIndexOf,
  matchingIn,
  prepareCss,
  rulesMatching,
  viewOf,
} from "../core/css-index";
import type { CssEntry, CssIndex, Keyframes } from "../core/css-index";
import { styleOf, textOf } from "../core/dom";
import { REDUCE_QUERY } from "../core/keywords";
import { indexed } from "../core/native";
import { leadingNumber } from "../core/number";
import { code } from "../core/sheet";
import {
  animationNameOf,
  listOf,
  msOf,
  transitionAt,
  transitionDurationOf,
} from "../core/transitions";
import { resolve, SMALL_TRAVEL, travelOf } from "../core/travel";
import type { Box } from "../core/travel";
import type {
  CardCopy,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "motion-reduced";

const MOVE_VIEW = `${RULE_ID}:move`;

const REDUCE_VIEW = `${RULE_ID}:reduce`;

const MOVING = new Set([
  "bottom",
  "inset",
  "left",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "margin-top",
  "offset-distance",
  "right",
  "rotate",
  "scale",
  "top",
  "transform",
  "translate",
]);

const MOVING_PREFIXES = ["inset-", "offset-"];

const STILL = new Set(["", "0", "0%", "0px", "initial", "none", "unset"]);

const MOTION_HINT = /reduc|motion/iu;

const moving = (name: string): boolean =>
  MOVING.has(name) || MOVING_PREFIXES.some((prefix) => hasPrefix(name, prefix));

const movesFrames = (frames: Keyframes | undefined): boolean =>
  frames !== undefined && !frames.rotateOnly && [...frames.props].some(moving);

const keyframesOf = (
  name: string,
  index: CssIndex,
  outer: CssIndex
): Keyframes | undefined =>
  index.keyframes.get(name) ?? outer.keyframes.get(name);

const loopingAnimation = (
  style: CSSStyleDeclaration,
  index: CssIndex,
  outer: CssIndex
): string | null => {
  const names = listOf(style.animationName);
  const durations = listOf(style.animationDuration);
  const counts = listOf(style.animationIterationCount);
  const states = listOf(style.animationPlayState);

  for (const [position, name] of indexed(names)) {
    const count = transitionAt(counts, position);

    if (
      name !== "none" &&
      msOf(transitionAt(durations, position)) > 0 &&
      transitionAt(states, position) !== "paused" &&
      (count === "infinite" || Number(count) > 1) &&
      movesFrames(keyframesOf(name, index, outer))
    ) {
      return name;
    }
  }

  return null;
};

const FLAT_TURN = /^(?:none|rotatez?\([^)]*\)|\s)*$/iu;

const movesTo = (name: string, value: string, turns: RegExp): boolean =>
  moving(name) &&
  !STILL.has(value.toLowerCase()) &&
  !((name === "transform" || name === "rotate") && turns.test(value));

const movesOnState = (entry: CssEntry): string | null => {
  for (const [name, value] of entry.props) {
    if (movesTo(name, value, FLAT_TURN)) {
      return name;
    }
  }

  return null;
};

const boxOf = (el: Element, style: CSSStyleDeclaration): Box => {
  const rect = el.getBoundingClientRect();

  return {
    font: leadingNumber(style.fontSize) || 16,
    height: rect.height,
    root:
      leadingNumber(
        getComputedStyle(el.ownerDocument.documentElement).fontSize
      ) || 16,
    width: rect.width,
  };
};

const travelsFar = (
  el: Element,
  entry: CssEntry,
  rest: CSSStyleDeclaration
): string | null => {
  let box: Box | null = null;

  for (const [name, value] of entry.props) {
    const resting = rest.getPropertyValue(name).trim();

    if (!movesTo(name, value, FLAT_TURN) || resting === value) {
      continue;
    }

    const lookup = (custom: string): string => {
      const own = entry.style?.getPropertyValue(custom) ?? "";

      return own === "" ? rest.getPropertyValue(custom) : own;
    };

    box ??= boxOf(el, rest);

    if (
      travelOf(name, resolve(value, lookup), resolve(resting, lookup), box) >
      SMALL_TRAVEL
    ) {
      return name;
    }
  }

  return null;
};

const keepMove = (entry: CssEntry): boolean =>
  entry.states.size > 0 &&
  entry.pseudo === "" &&
  !entry.mentions.reduced &&
  movesOnState(entry) !== null;

const keepReduced = (entry: CssEntry): boolean => entry.mentions.reduced;

const transitioned = (style: CSSStyleDeclaration, name: string): boolean => {
  const properties = listOf(style.transitionProperty);
  const durations = listOf(style.transitionDuration);

  return properties.some(
    (property, position) =>
      (property === "all" || property === name) &&
      msOf(transitionAt(durations, position)) > 0
  );
};

const movingTransition = (
  el: Element,
  style: CSSStyleDeclaration,
  index: CssIndex,
  ctx: RuleContext
): string | null => {
  const view = viewOf(index, MOVE_VIEW, keepMove);

  if (view.size === 0) {
    return null;
  }

  for (const entry of matchingIn(el, view).hits) {
    const name = travelsFar(el, entry, style);

    if (
      name !== null &&
      conditionsHold(entry, ctx) &&
      transitioned(style, name)
    ) {
      return name;
    }
  }

  return null;
};

const HIDDEN_REST: ReadonlyMap<string, RegExp> = new Map([
  ["opacity", /^0(?:\.0+)?%?$/u],
  ["visibility", /^hidden$/u],
]);

const ANY_REST: ReadonlyMap<string, RegExp> = new Map(
  [...HIDDEN_REST.keys()].map((name) => [name, /./u])
);

const CONTENT = "audio, canvas, iframe, img, input, picture, svg, video";

const SHOWN_REST: Readonly<Record<string, string>> = {
  opacity: "opacity: 1;",
  visibility: "visibility: visible;",
};

const SHOWN_CLASS: Readonly<Record<string, string>> = {
  opacity: "opacity-100",
  visibility: "visible",
};

const hiddenAtRest = (el: Element, ctx: RuleContext): string => {
  if (
    textOf(el, 1) === "" &&
    !el.matches(CONTENT) &&
    !el.querySelector(CONTENT)
  ) {
    return "";
  }

  const rules = rulesMatching(el, ANY_REST, ctx) ?? [];
  const inline = el instanceof HTMLElement || el instanceof SVGElement;
  const styles = [
    ...rules,
    ...(inline ? [{ exact: true, style: el.style }] : []),
  ];

  for (const [name, hidden] of HIDDEN_REST) {
    const set = styles.filter(
      ({ style }) => style.getPropertyValue(name) !== ""
    );

    if (
      set.some(({ exact }) => exact) &&
      set.every(({ style }) => hidden.test(style.getPropertyValue(name).trim()))
    ) {
      return name;
    }
  }

  return "";
};

const HINTED = new WeakMap<CssIndex, boolean>();

const hinted = (index: CssIndex): boolean => {
  const known = HINTED.get(index);

  if (known !== undefined) {
    return known;
  }

  const value = index.entries.some(
    (entry) =>
      !entry.mentions.reduced &&
      MOTION_HINT.test(entry.selector) &&
      entry.animates
  );

  HINTED.set(index, value);

  return value;
};

const hasTransition = (el: Element, ctx: RuleContext): boolean =>
  listOf(transitionDurationOf(el, ctx)).some((value) => msOf(value) > 0);

const movers = (el: Element, ctx: RuleContext): boolean =>
  viewOf(cssIndexOf(el, ctx), MOVE_VIEW, keepMove).size > 0;

const osReduces = (ctx: RuleContext): boolean =>
  ctx.pass(`${RULE_ID}:os`, () => ctx.win.matchMedia(REDUCE_QUERY).matches);

const motionOf = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Finding | null => {
  const index = cssIndexOf(el, ctx);

  if (style.animationName !== "none") {
    const outer = documentIndexOf(el, ctx);
    const name = loopingAnimation(style, index, outer);

    return name === null || !outer.complete || hinted(outer)
      ? null
      : {
          data: { kind: "animation", name, rest: hiddenAtRest(el, ctx) },
          rule: RULE_ID,
          tier: "improve",
        };
  }

  const moved = movingTransition(el, style, index, ctx);

  return moved === null
    ? null
    : {
        data: { kind: "transition", name: moved },
        rule: RULE_ID,
        tier: "improve",
      };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    (animationNameOf(el, ctx) === "none" &&
      !(
        transitionDurationOf(el, ctx) !== "0s" &&
        movers(el, ctx) &&
        hasTransition(el, ctx)
      )) ||
    (ctx.target === "aaa" && osReduces(ctx))
  ) {
    return null;
  }

  const finding = motionOf(el, styleOf(el), ctx);

  if (finding === null) {
    return null;
  }

  const index = cssIndexOf(el, ctx);

  if (!index.complete || hinted(index)) {
    return null;
  }

  const reduced = matchingIn(el, viewOf(index, REDUCE_VIEW, keepReduced));

  return reduced.hits.length > 0 || reduced.unsure.length > 0 ? null : finding;
};

const TAILWIND_ANIMATION = /^(?:[\w-]+:)*animate-/u;

const TAILWIND_TRANSITION = /^(?:[\w-]+:)*transition(?:-|$)/u;

const headline = (): string => "keeps moving with reduced motion on";

const value = (): string => "keeps moving";

const shownAtRest = (issue: Issue): string =>
  SHOWN_REST[String(issue.data?.rest)] ?? "";

const fix = (issue: Issue): Fix => {
  if (issue.data?.kind === "transition") {
    return {
      code: "@media (prefers-reduced-motion: reduce) { transition: none; }",
      text: "turn the movement off when the system asks for less motion",
    };
  }

  const shown = shownAtRest(issue);

  return shown === ""
    ? {
        code: "@media (prefers-reduced-motion: reduce) { animation: none; }",
        text: "stop the animation, or swap it for a fade, when the system asks for less motion",
      }
    : {
        code: `@media (prefers-reduced-motion: reduce) { animation: none; ${shown} }`,
        text: `stop the animation when the system asks for less motion, and set ${shown.replace(";", "")}, because without the animation it stays hidden`,
      };
};

const card = (issue: Issue): CardCopy => {
  const transition = issue.data?.kind === "transition";
  const classes = [...issue.el.classList];
  const utility = transition ? TAILWIND_TRANSITION : TAILWIND_ANIMATION;
  const property = transition ? "transition" : "animation";
  const line = transition
    ? "Turned off when the system asks"
    : "Stopped when the system asks";

  const shown = shownAtRest(issue);

  if (classes.some((name) => utility.test(name))) {
    return {
      line,
      sheet: [
        code(
          "+",
          `motion-reduce:${transition ? "transition" : "animate"}-none`
        ),
        ...(shown === ""
          ? []
          : [
              code(
                "+",
                `motion-reduce:${SHOWN_CLASS[String(issue.data?.rest)]}`
              ),
            ]),
      ],
    };
  }

  return {
    line,
    sheet: [
      code("+", "@media (prefers-reduced-motion) {"),
      code("+", `  ${property}: none;`),
      ...(shown === "" ? [] : [code("+", `  ${shown}`)]),
      code("+", "}"),
    ],
  };
};

const motionReduced: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-motion",
    help: "this animation keeps running when the system asks for less motion.",
    id: RULE_ID,
    label: "reduced motion override",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "motion ignores reduced motion",
    wcag: "",
  },
  prepare: prepareCss,
  scope: "element",
  value,
};

export { motionReduced };
