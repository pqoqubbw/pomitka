import { DOC } from "../../core/doc";
import { headlineOf } from "../../report/describe";
import { idOf } from "../../report/json";
import type { Issue } from "../../types";
import { isFine } from "../answered";
import { sentence } from "../category";
import { MONO_STACK, SANS_STACK } from "../fonts";
import type { CardAt, Ctx, Slice, SliceFactory } from "../shell/types";
import { copyOf } from "./body";
import { specOf } from "./spec";
import { tagParts } from "./tag";
import { cardView } from "./view";
import type { CardModel, Page } from "./view";

const MONO_FONT = `500 12px ${MONO_STACK}`;
const SANS_FONT = `500 13px ${SANS_STACK}`;
const HEAD = {
  gap: 8,
  host: 6,
  pad: 10,
  spec: 19,
  tile: 20,
  width: 288,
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
  let order: string[] = [];
  let shown: string | null = null;
  let current: Issue | null = null;

  const follow = (at: CardAt, list: readonly Issue[]): Issue | undefined => {
    const keys = new Set(list.map((issue) => issue.key));

    if (at === seen) {
      const was = Math.max(0, order.indexOf(shown ?? ""));
      const kept = order.filter((key) => keys.has(key));
      const known = new Set(kept);

      order = [
        ...kept,
        ...list.flatMap((issue) => (known.has(issue.key) ? [] : [issue.key])),
      ];

      shown = keys.has(shown ?? "")
        ? shown
        : (order[Math.min(was, order.length - 1)] ?? null);
    } else {
      seen = at;
      order = list.map((issue) => issue.key);
      shown = firstOf(at, list)?.key ?? null;
    }

    return list.find((issue) => issue.key === shown);
  };

  const modelOf = (
    at: CardAt,
    issue: Issue,
    page: Page | null,
    copied: boolean
  ): CardModel => {
    const data = ctx.data();
    const rule = instance.ruleOf(issue.rule);
    const spec = specOf(issue, rule);
    const host = hostOf();
    const budget =
      HEAD.width -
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
      page,
      spec,
      tag: tagParts(at.el, data.componentOf(at.el), budget, (text) =>
        measure(MONO_FONT, text)
      ),
      title: sentence(rule ? headlineOf(issue, rule) : issue.rule),
    };
  };

  const paint = (): boolean => {
    const at = ctx.card();

    if (at === null) {
      seen = null;
      current = null;

      return false;
    }

    const data = ctx.data();
    const list = data.byElement(at.el);
    const issue = follow(at, list);

    current = issue ?? null;

    if (issue === undefined) {
      return false;
    }

    const page =
      at.from === "canvas" && order.length > 1
        ? { index: order.indexOf(issue.key), total: order.length }
        : null;
    const copied = ctx.copied("card");
    const sig = [
      data.version,
      data.elementId(at.el),
      issue.key,
      issue.answered,
      page === null ? "" : `${page.index}/${page.total}`,
      copied,
    ].join("|");

    return ctx.region("card", sig, () => [
      cardView(modelOf(at, issue, page, copied)),
    ]);
  };

  const step = (by: number): void => {
    if (order.length < 2) {
      return;
    }

    const index = order.indexOf(shown ?? "");

    shown = order[(index + by + order.length) % order.length] ?? shown;
    ctx.schedule();
  };

  const answer = (value: "fine" | null): void => {
    if (current === null) {
      return;
    }

    if (ctx.keyed()) {
      ctx.still();
    }

    ctx.swapNext();

    if (instance.answer(idOf(current), value)) {
      ctx.announce(value === null ? "Restored" : "Ignored");
      ctx.focusSoon(value === null ? "card:ignore" : "card:restore");
    }
  };

  return {
    actions: {
      copy: () => {
        if (current !== null) {
          ctx.copy(instance.markdown([current]), "card");
        }
      },
      ignore: () => {
        answer("fine");
      },
      next: () => {
        step(1);
      },
      prev: () => {
        step(-1);
      },
      restore: () => {
        answer(null);
      },
    },
    id: "card",
    key: (event) => {
      if (
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
        ctx.card()?.from !== "canvas" ||
        order.length < 2
      ) {
        return false;
      }

      step(event.key === "ArrowLeft" ? -1 : 1);

      return true;
    },
    paint,
  };
};

export { cardSlice };
