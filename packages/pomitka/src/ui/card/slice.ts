import { DOC } from "../../core/doc";
import { capitalize } from "../../core/text";
import { WIN } from "../../core/win";
import { headlineOf } from "../../report/describe";
import { idOf } from "../../report/json";
import type { Issue } from "../../types";
import { isFine } from "../answered";
import { sentence } from "../category";
import { EDGE } from "../dock";
import { MONO_STACK, SANS_STACK } from "../fonts";
import type { CardAt, Ctx, Slice, SliceFactory } from "../shell/types";
import { copyOf } from "./body";
import { CARD_WIDTH } from "./css";
import { specOf } from "./spec";
import { tagParts } from "./tag";
import { cardView } from "./view";
import type { CardModel } from "./view";

const MONO_FONT = `500 12px ${MONO_STACK}`;
const SANS_FONT = `500 13px ${SANS_STACK}`;
const HEAD = {
  gap: 8,
  host: 6,
  inset: 32,
  pad: 10,
  spec: 19,
  tile: 20,
};
const WIDTH_CAP = 500;

const createMeter = (): ((font: string, text: string) => number) => {
  const widths = new Map<string, number>();
  let meter: CanvasRenderingContext2D | null = null;

  return (font, text) => {
    const key = `${DOC.fonts(document).status}\u0000${font}\u0000${text}`;
    let width = widths.get(key);

    if (width === undefined) {
      meter ??= DOC.createTag(document, "canvas").getContext("2d");

      if (meter === null) {
        return text.length * 7;
      }

      if (widths.size >= WIDTH_CAP) {
        widths.clear();
      }

      meter.font = font;
      ({ width } = meter.measureText(text));
      widths.set(key, width);
    }

    return width;
  };
};

const hostOf = (): string | null =>
  window.self === window.top ? null : location.hostname || null;

const firstOf = (at: CardAt, list: readonly Issue[]): Issue | undefined =>
  list.find((issue) => issue.key === at.key) ??
  list.find((issue) => issue.rule === at.rule && !isFine(issue)) ??
  list.find((issue) => issue.rule === at.rule) ??
  list[0];

const cardSlice: SliceFactory = (ctx: Ctx): Slice => {
  const { instance } = ctx;
  const measure = createMeter();
  let seen: CardAt | null = null;
  let shown: string | null = null;
  let current: Issue | null = null;

  const follow = (at: CardAt, list: readonly Issue[]): Issue | undefined => {
    const kept =
      at === seen ? list.find((issue) => issue.key === shown) : undefined;
    const issue = kept ?? firstOf(at, list);

    seen = at;
    shown = issue?.key ?? null;

    return issue;
  };

  const titleOf = (issue: Issue): string => {
    const rule = instance.ruleOf(issue.rule);

    return capitalize(rule ? headlineOf(issue, rule) : issue.rule);
  };

  const modelOf = (at: CardAt, issue: Issue, copied: boolean): CardModel => {
    const data = ctx.data();
    const rule = instance.ruleOf(issue.rule);
    const spec = specOf(issue, rule);
    const host = hostOf();
    const budget =
      Math.min(CARD_WIDTH, WIN.innerWidth - EDGE * 2) -
      HEAD.inset -
      HEAD.tile -
      HEAD.gap -
      HEAD.pad -
      (spec.href === null ? 0 : HEAD.gap + HEAD.spec) -
      (host === null ? 0 : measure(SANS_FONT, host) + HEAD.host);

    return {
      canIgnore: issue.tier !== "certain",
      copied,
      copy: rule
        ? copyOf(issue, rule)
        : { line: sentence(issue.reason ?? ""), sheet: [] },
      group: data.groupOf(issue.rule),
      host,
      id: data.elementId(at.el),
      ignored: isFine(issue),
      spec,
      tag: tagParts(at.el, data.componentOf(at.el), budget, (text) =>
        measure(MONO_FONT, text)
      ),
      title: titleOf(issue),
    };
  };

  const paint = (): void => {
    const at = ctx.card();

    if (at === null) {
      seen = null;
      current = null;

      return;
    }

    const data = ctx.data();
    const list = data.byElement(at.el);
    const issue = follow(at, list);

    current = issue ?? null;

    if (issue === undefined) {
      return;
    }

    const copied = ctx.copied(`card:${issue.key}`);
    const sig = [
      data.version,
      data.elementId(at.el),
      issue.key,
      issue.answered,
      copied,
    ].join("|");

    ctx.region("card", sig, () => [cardView(modelOf(at, issue, copied))]);
  };

  const answer = (value: "fine" | null): void => {
    if (current === null) {
      return;
    }

    if (ctx.keyed()) {
      ctx.still();
    }

    if (instance.answer(idOf(current), value)) {
      ctx.announce(value === null ? "Restored" : "Ignored");
      ctx.focusSoon(value === null ? "card:ignore" : "card:restore");
    }
  };

  return {
    actions: {
      copy: () => {
        if (current !== null) {
          ctx.copy(instance.markdown([current]), `card:${current.key}`);
        }
      },
      ignore: () => {
        answer("fine");
      },
      restore: () => {
        answer(null);
      },
    },
    id: "card",
    paint,
  };
};

export { cardSlice };
