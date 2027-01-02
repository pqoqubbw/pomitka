import { hasPrefix } from "../core/affix";
import {
  WHITE,
  luminance,
  over,
  parseColor,
  premultiply,
  toLinear,
  unpremultiply,
} from "../core/color";
import type { Rgba } from "../core/color";
import { freed, freeOf } from "../core/cover";
import { DOC } from "../core/doc";
import { describe, isInert, isRendered } from "../core/dom";
import { checkVisibilityOf, parentOf } from "../core/el";
import { reachOfPseudo, sizeOfPseudo } from "../core/fills";
import { SCROLLING } from "../core/keywords";
import { indexed } from "../core/native";
import { leadingNumber } from "../core/number";
import { isolates, ITEM } from "../core/order";
import { note } from "../core/sheet";
import { WIN } from "../core/win";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Frame = {
  offset: number;
  opacity: number;
  bg: Rgba | null;
  dim: number;
  ink: number;
  visible: boolean;
};

type Sample = { t: number; v: number; color: Rgba | null };

type Swing = { start: number; end: number; up: boolean; low: number };

type Analysis = { exact: boolean; pairs: number; red: number };

type Flash = {
  analysis: Analysis;
  area: number;
  field: number;
  measured: boolean;
  where: string;
};

type Pace = { delay: number; duration: number; easing: string };

type Shift = {
  at: number;
  end: number;
  exact: boolean;
  from: Frame;
  last: Frame;
  open: boolean;
  pace: Pace;
  property: string;
  seen: Frame;
};

const RULE_ID = "flashes";

const STEP = 0.1;

const DARK = 0.8;

const WINDOW_MS = 1000;

const MIN_PAIRS = 4;

const FIELD_W = 341;

const FIELD_H = 256;

const FIELD_AREA = FIELD_W * FIELD_H * 0.25;

const MAX_SAMPLES = 2000;

const RED_SHARE = 0.8;

const RED_DISTANCE = 0.2;

const INPUT_SCAN_MS = 400;

const SHIFT_KEEP_MS = 2000;

const FIRST_SCAN_MS = 1000;

const LUMA_KEYS = new Set([
  "opacity",
  "backgroundColor",
  "background",
  "visibility",
  "color",
  "filter",
]);

const EXACT_KEYS = new Set([
  "opacity",
  "backgroundColor",
  "background",
  "visibility",
]);

const LUMA_PROPERTIES = new Set([
  "opacity",
  "background-color",
  "background",
  "visibility",
  "color",
  "filter",
]);

const EXACT_PROPERTIES = new Set([
  "opacity",
  "background-color",
  "background",
  "visibility",
]);

const RECHECK_EVENTS = [
  "animationstart",
  "animationcancel",
  "animationend",
  "transitionend",
];

const FILTER_AMOUNT =
  /(?<fn>brightness|invert)\((?<amount>[\d.]+)(?<unit>%?)\)/u;

const PSEUDOS: ReadonlySet<string> = new Set(["::before", "::after"]);

const D65_UV = { u: 0.1978, v: 0.4683 };

const chromaticity = (color: Rgba): { u: number; v: number } => {
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  const x = 0.4124 * r + 0.3576 * g + 0.1805 * b;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = 0.0193 * r + 0.1192 * g + 0.9505 * b;
  const sum = x + 15 * y + 3 * z;

  return sum < 1e-6 ? D65_UV : { u: (4 * x) / sum, v: (9 * y) / sum };
};

const isRed = (color: Rgba): boolean => {
  const sum = color.r + color.g + color.b;

  return sum > 0 && color.r / sum >= RED_SHARE;
};

const redShift = (from: Rgba, to: Rgba): boolean => {
  if (isRed(from) === isRed(to)) {
    return false;
  }

  const a = chromaticity(from);
  const b = chromaticity(to);

  return Math.hypot(a.u - b.u, a.v - b.v) > RED_DISTANCE;
};

const filterProxy = (value: string): number => {
  const match = FILTER_AMOUNT.exec(value);

  if (!match?.groups) {
    return 1;
  }

  const raw = Number(match.groups.amount);
  const amount = match.groups.unit === "%" ? raw / 100 : raw;

  return match.groups.fn === "invert"
    ? Math.abs(1 - amount)
    : Math.min(amount, 1);
};

const colorOf = (value: unknown): Rgba | null => {
  if (typeof value !== "string") {
    return null;
  }

  return parseColor(value.trim().toLowerCase())?.rgba ?? null;
};

const fill = (frames: ComputedKeyframe[], key: string): unknown[] => {
  const values = frames.map((frame) => frame[key]);
  const first = values.find((value) => value !== undefined);
  let last: unknown = first;

  return values.map((value) => {
    if (value !== undefined) {
      last = value;
    }

    return last;
  });
};

const framesOf = (
  frames: ComputedKeyframe[],
  style: CSSStyleDeclaration
): Frame[] => {
  const opacity = fill(frames, "opacity");
  const bg = fill(frames, "backgroundColor");
  const short = fill(frames, "background");
  const visibility = fill(frames, "visibility");
  const color = fill(frames, "color");
  const filter = fill(frames, "filter");
  const baseBg = colorOf(style.backgroundColor);
  const baseColor = colorOf(style.color);

  return frames.map((frame, index) => {
    const alpha = Number(opacity[index] ?? style.opacity);
    const visible = (visibility[index] ?? style.visibility) !== "hidden";
    const text = colorOf(color[index]) ?? baseColor;
    const dimmed = filter[index];

    return {
      bg: colorOf(bg[index]) ?? colorOf(short[index]) ?? baseBg,
      dim: filterProxy(typeof dimmed === "string" ? dimmed : "none"),
      ink: color[index] === undefined || !text ? 1 : luminance(text),
      offset: frame.computedOffset,
      opacity: Number.isFinite(alpha) ? alpha : 1,
      visible,
    };
  });
};

const seenIn = (style: CSSStyleDeclaration): Frame => {
  const ink = colorOf(style.color);

  return {
    bg: colorOf(style.backgroundColor),
    dim: filterProxy(style.filter),
    ink: ink ? luminance(ink) : 1,
    offset: 0,
    opacity: Number(style.opacity),
    visible: style.visibility !== "hidden",
  };
};

const proxyOf = ({ dim, ink, opacity, visible }: Frame): number =>
  visible ? opacity * dim * ink : 0;

const under = (el: Element, pseudo: string | null): Element | null =>
  pseudo === null ? parentOf(el) : el;

const backdropOf = (el: Element, pseudo: string | null = null): Rgba | null => {
  let below: Rgba = { a: 0, b: 0, g: 0, r: 0 };

  for (let node = under(el, pseudo); node; node = parentOf(node)) {
    const style = getComputedStyle(node);

    if (
      style.backgroundImage !== "none" ||
      Number(style.opacity) < 1 ||
      style.filter !== "none" ||
      style.mixBlendMode !== "normal"
    ) {
      return null;
    }

    const color = colorOf(style.backgroundColor);

    if (color && color.a > 0) {
      below = over(premultiply(below), premultiply(color));

      if (below.a >= 1) {
        return below;
      }
    }
  }

  return over(premultiply(below), WHITE);
};

const paint = (frame: Frame, backdrop: Rgba): Rgba => {
  const bg = frame.bg ?? { a: 0, b: 0, g: 0, r: 0 };
  const alpha = frame.visible ? bg.a * frame.opacity : 0;

  return over(premultiply({ ...bg, a: alpha }), backdrop);
};

const paintable = (
  frames: readonly Frame[],
  keys: ReadonlySet<string>,
  style: CSSStyleDeclaration
): boolean =>
  [...keys].every((key) => EXACT_KEYS.has(key)) &&
  style.backgroundImage === "none" &&
  style.filter === "none" &&
  style.mixBlendMode === "normal" &&
  frames.some((frame) => (frame.bg?.a ?? 0) > 0);

const order = (offsets: readonly number[], reverse: boolean): number[] =>
  reverse ? offsets.map((offset) => 1 - offset) : [...offsets];

const isReversed = (direction: string, iteration: number): boolean => {
  if (direction === "reverse") {
    return true;
  }

  if (direction === "alternate") {
    return iteration % 2 === 1;
  }

  return direction === "alternate-reverse" && iteration % 2 === 0;
};

const unroll = (
  values: readonly { v: number; color: Rgba | null; offset: number }[],
  duration: number,
  iterations: number,
  direction: string
): Sample[] => {
  const samples: Sample[] = [];
  const count = Math.min(
    iterations,
    Math.ceil((2 * WINDOW_MS) / duration) + 1,
    Math.floor(MAX_SAMPLES / Math.max(values.length, 1))
  );

  for (let iteration = 0; iteration < count; iteration += 1) {
    const reverse = isReversed(direction, iteration);
    const times = order(
      values.map((value) => value.offset),
      reverse
    );
    const points = values.map((value, index) => ({
      color: value.color,
      t: (iteration + (times[index] ?? 0)) * duration,
      v: value.v,
    }));

    samples.push(...(reverse ? points.toReversed() : points));
  }

  return samples;
};

const swingsOf = (samples: readonly Sample[]): Swing[] => {
  const swings: Swing[] = [];
  const [first] = samples;

  if (!first) {
    return swings;
  }

  let low = first;
  let high = first;
  let start: Sample | null = null;
  let peak = first;
  let up = true;

  for (const sample of samples) {
    if (start === null) {
      if (sample.v <= low.v) {
        low = sample;
      }

      if (sample.v >= high.v) {
        high = sample;
      }

      if (sample.v - low.v >= STEP) {
        start = low;
        up = true;
        peak = sample;
      } else if (high.v - sample.v >= STEP) {
        start = high;
        up = false;
        peak = sample;
      }

      continue;
    }

    if (up ? sample.v >= peak.v : sample.v <= peak.v) {
      peak = sample;
    } else if (Math.abs(peak.v - sample.v) >= STEP) {
      swings.push({
        end: peak.t,
        low: Math.min(start.v, peak.v),
        start: start.t,
        up,
      });

      start = peak;
      peak = sample;
      up = !up;
    }
  }

  if (start && Math.abs(peak.v - start.v) >= STEP) {
    swings.push({
      end: peak.t,
      low: Math.min(start.v, peak.v),
      start: start.t,
      up,
    });
  }

  return swings;
};

const pairsIn = (swings: readonly Swing[]): number => {
  let best = 0;

  for (const [index, first] of indexed(swings)) {
    const limit = first.start + WINDOW_MS;
    let pairs = 0;
    let open: Swing | null = null;

    for (const swing of swings.slice(index)) {
      if (swing.end > limit) {
        break;
      }

      if (open && open.up !== swing.up) {
        pairs += 1;
        open = null;
      } else {
        open = swing;
      }
    }

    best = Math.max(best, pairs);
  }

  return best;
};

const redSwings = (samples: readonly Sample[]): Swing[] => {
  const swings: Swing[] = [];

  for (const [index, sample] of indexed(samples)) {
    const next = samples[index + 1];

    if (
      next &&
      sample.color &&
      next.color &&
      redShift(sample.color, next.color)
    ) {
      swings.push({
        end: next.t,
        low: 0,
        start: sample.t,
        up: isRed(next.color),
      });
    }
  }

  return swings;
};

const analyse = (
  frames: readonly Frame[],
  exact: boolean,
  backdrop: Rgba | null,
  timing: { duration: number; iterations: number; direction: string }
): Analysis => {
  const values = frames.map((frame) => {
    const color = exact && backdrop ? paint(frame, backdrop) : null;

    return {
      color,
      offset: frame.offset,
      v: color ? luminance(color) : proxyOf(frame),
    };
  });
  const samples = unroll(
    values,
    timing.duration,
    timing.iterations,
    timing.direction
  );
  const swings = swingsOf(samples).filter(
    (swing) => !exact || swing.low < DARK
  );

  return {
    exact,
    pairs: pairsIn(swings),
    red: exact ? pairsIn(redSwings(samples)) : 0,
  };
};

const progressOf = (() => {
  let probe: { animation: Animation; effect: KeyframeEffect } | null = null;

  return (pace: Pace, elapsed: number): number => {
    if (probe === null) {
      const effect = new KeyframeEffect(null, null, { fill: "both" });

      probe = { animation: new Animation(effect, null), effect };
    }

    probe.effect.updateTiming(pace);
    probe.animation.currentTime = pace.delay + elapsed;

    return Math.min(
      Math.max(probe.effect.getComputedTiming().progress ?? 0, 0),
      1
    );
  };
})();

const mixed = (from: number, to: number, share: number): number =>
  from + (to - from) * share;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const mixedColor = (
  from: Rgba | null,
  to: Rgba | null,
  share: number
): Rgba => {
  const a = premultiply(from ?? CLEAR);
  const b = premultiply(to ?? CLEAR);

  return unpremultiply({
    a: mixed(a.a, b.a, share),
    b: mixed(a.b, b.b, share),
    g: mixed(a.g, b.g, share),
    r: mixed(a.r, b.r, share),
  });
};

const between = (from: Frame, to: Frame, share: number): Frame => {
  if (share <= 0) {
    return from;
  }

  return share >= 1
    ? to
    : {
        bg: mixedColor(from.bg, to.bg, share),
        dim: mixed(from.dim, to.dim, share),
        ink: mixed(from.ink, to.ink, share),
        offset: share,
        opacity: mixed(from.opacity, to.opacity, share),
        visible: from.visible || to.visible,
      };
};

const PART: Record<string, keyof Frame> = {
  background: "bg",
  "background-color": "bg",
  color: "ink",
  filter: "dim",
  opacity: "opacity",
  visibility: "visible",
};

const lookAt = (shift: Shift, time: number): Frame => {
  const start = Math.min(shift.at + Math.max(shift.pace.delay, 0), shift.end);

  if (time >= shift.end) {
    return shift.last;
  }

  return time <= start
    ? shift.from
    : between(shift.from, shift.last, (time - start) / (shift.end - start));
};

type Track = { next: number; part: keyof Frame; shifts: Shift[] };

const FAINT_PARTS: ReadonlySet<keyof Frame> = new Set(["dim", "ink"]);

const tracksOf = (shifts: readonly Shift[]): Track[] => {
  const tracks = new Map<keyof Frame, Track>();

  for (const shift of shifts) {
    const part = PART[shift.property];
    const track = part && tracks.get(part);

    if (track) {
      track.shifts.push(shift);
    } else if (part) {
      tracks.set(part, { next: 1, part, shifts: [shift] });
    }
  }

  return [...tracks.values()];
};

const stillAt = (snap: Shift, tracks: readonly Track[]): Frame => {
  const frame = { ...snap.seen };

  for (const part of FAINT_PARTS) {
    if (!tracks.some((track) => track.part === part)) {
      Object.assign(frame, { [part]: 1 });
    }
  }

  return frame;
};

const frameAt = (t: number, snap: Shift, tracks: readonly Track[]): Frame => {
  const frame = stillAt(snap, tracks);

  for (const { next, part, shifts } of tracks) {
    const shift = shifts[next - 1];

    if (
      shift &&
      shift.at <= snap.at &&
      (t <= shift.end || snap.at < shift.end)
    ) {
      Object.assign(frame, { [part]: lookAt(shift, t)[part] });
    }
  }

  return frame;
};

const looksOf = (
  shifts: readonly Shift[],
  now: number
): { frame: Frame; t: number }[] => {
  let [snap] = shifts;
  let next = 1;

  if (!snap) {
    return [];
  }

  const looks: { frame: Frame; t: number }[] = [];
  const tracks = tracksOf(shifts);
  const times = new Set(
    shifts.flatMap(({ at, end }) => (end > now ? [at] : [at, end]))
  );

  for (const t of [...times].toSorted((a, b) => a - b)) {
    looks.push({ frame: frameAt(t, snap, tracks), t });

    const before = next;

    for (let shift = shifts[next]; shift && shift.at <= t;) {
      snap = shift;
      next += 1;
      shift = shifts[next];
    }

    if (next > before) {
      for (const track of tracks) {
        while ((track.shifts[track.next]?.at ?? Infinity) <= t) {
          track.next += 1;
        }
      }

      looks.push({ frame: frameAt(t, snap, tracks), t });
    }
  }

  return looks;
};

const drawn = (style: CSSStyleDeclaration): boolean =>
  style.display !== "none" &&
  style.content !== "none" &&
  style.content !== "normal";

const MEASURE_REASON =
  "couldn't measure the brightness change, because text, images or filters set its colors";

const SIZE_REASON =
  "couldn't measure how large the flashing text of the pseudo-element is";

const GLYPH_WIDTH = 1.2;

const GLYPH_HEIGHT = 1.5;

const QUOTES = 2;

const PLAIN_TEXT = /^(?:\s*"(?:[^"\\]|\\.)*")+(?:\s*\/.*)?$/su;

const blockOf = (el: Element): Element => {
  let block = el;
  let parent = parentOf(block);

  while (parent !== null && getComputedStyle(block).display === "inline") {
    block = parent;
    parent = parentOf(block);
  }

  return block;
};

const mostOf = (
  el: Element,
  host: DOMRect,
  style: CSSStyleDeclaration
): DOMRect => {
  if (!PLAIN_TEXT.test(style.content)) {
    return blockOf(el).getBoundingClientRect();
  }

  const size = leadingNumber(style.fontSize);
  const wide = ["paddingLeft", "paddingRight"] as const;
  const tall = ["paddingTop", "paddingBottom"] as const;
  const letters = Math.max(style.content.length - QUOTES, 0);
  let width =
    letters * (size * GLYPH_WIDTH + (leadingNumber(style.letterSpacing) || 0));
  let height = size * GLYPH_HEIGHT;

  for (const side of wide) {
    width += leadingNumber(style[side]);
  }

  for (const side of tall) {
    height += leadingNumber(style[side]);
  }

  return new DOMRect(
    host.left,
    host.top,
    Math.min(width, host.width),
    height * Math.max(1, Math.ceil(width / Math.max(host.width, 1)))
  );
};

type Spot = { box: DOMRect; measured: boolean; style: CSSStyleDeclaration };

const spotOf = (el: Element, pseudo: string | null): Spot => {
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el, pseudo);

  if (pseudo === null) {
    return { box: rect, measured: true, style };
  }

  if (style.position === "absolute" || style.position === "fixed") {
    return {
      box: reachOfPseudo(el, style.position, style),
      measured: true,
      style,
    };
  }

  const [width, height] = sizeOfPseudo(style);

  return Number.isNaN(width + height)
    ? { box: mostOf(el, rect, style), measured: false, style }
    : {
        box: new DOMRect(rect.left, rect.top, width, height),
        measured: true,
        style,
      };
};

const clipBox = (
  el: Element,
  pseudo: string | null,
  { box, style: own }: Spot
): DOMRect | null => {
  let { left, top, right, bottom } = box;
  let wide = WIN.innerWidth;
  let tall = WIN.innerHeight;
  let free = freeOf("", own);

  for (let node = under(el, pseudo); node; node = parentOf(node)) {
    const style = getComputedStyle(node);

    free = freed(free, style);

    if (free !== "") {
      free = freeOf(free, style);
      continue;
    }

    free = freeOf(free, style);

    if (SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY)) {
      wide = Math.min(wide, node.clientWidth);
      tall = Math.min(tall, node.clientHeight);
    } else if (style.overflowX !== "visible" || style.overflowY !== "visible") {
      const clip = node.getBoundingClientRect();

      left = Math.max(left, clip.left);
      top = Math.max(top, clip.top);
      right = Math.min(right, clip.right);
      bottom = Math.min(bottom, clip.bottom);
    }
  }

  return right > left && bottom > top
    ? new DOMRect(
        left,
        top,
        Math.min(right - left, wide),
        Math.min(bottom - top, tall)
      )
    : null;
};

const sunkBy = (
  host: Element,
  { box, style }: Spot
): "clear" | "hidden" | "partly" => {
  let seen: "clear" | "partly" = "clear";

  const layered =
    style.position !== "static" || ITEM.test(getComputedStyle(host).display);

  if (!layered || !hasPrefix(style.zIndex, "-")) {
    return seen;
  }

  for (
    let node: Element | null = host;
    node && node !== DOC.body(document) && !isolates(node);
    node = parentOf(node)
  ) {
    const { backgroundColor, backgroundImage } = getComputedStyle(node);
    const alpha = parseColor(backgroundColor)?.rgba.a ?? 0;
    const rect = node.getBoundingClientRect();

    if (
      alpha === 1 &&
      rect.left <= box.left &&
      rect.top <= box.top &&
      rect.right >= box.right &&
      rect.bottom >= box.bottom
    ) {
      return "hidden";
    }

    if (alpha > 0 || backgroundImage !== "none") {
      seen = "partly";
    }
  }

  return seen;
};

const fieldShare = (box: DOMRect): number =>
  Math.min(box.width, FIELD_W) * Math.min(box.height, FIELD_H);

const keysOf = (frames: ComputedKeyframe[]): Set<string> =>
  new Set(
    frames.flatMap((frame) =>
      Object.keys(frame).filter((key) => LUMA_KEYS.has(key))
    )
  );

const timingOf = (
  animation: Animation,
  effect: KeyframeEffect
): { duration: number; iterations: number; direction: string } | null => {
  const timing = effect.getComputedTiming();
  const rate = Math.abs(animation.playbackRate);
  const duration = Number(timing.duration) / (rate || 1);

  if (!(duration > 0) || rate === 0) {
    return null;
  }

  return {
    direction: effect.getTiming().direction ?? "normal",
    duration,
    iterations: timing.iterations ?? 1,
  };
};

const analysisOf = (
  animation: Animation,
  effect: KeyframeEffect,
  target: Element
): Analysis | null => {
  const pseudo = effect.pseudoElement;
  const style = getComputedStyle(target, pseudo);

  if (pseudo !== null && !(PSEUDOS.has(pseudo) && drawn(style))) {
    return null;
  }

  const keyframes = effect.getKeyframes();
  const keys = keysOf(keyframes);
  const timing = keys.size === 0 ? null : timingOf(animation, effect);

  if (!timing) {
    return null;
  }

  const frames = framesOf(keyframes, style);
  const backdrop = backdropOf(target, pseudo);
  const exact = backdrop !== null && paintable(frames, keys, style);

  return analyse(frames, exact, backdrop, timing);
};

const isShown = (el: Element, pseudo: string | null): boolean => {
  const parent = under(el, pseudo);

  return (
    isRendered(el) &&
    (parent === null ||
      checkVisibilityOf(parent, {
        checkOpacity: true,
        checkVisibilityCSS: true,
      }))
  );
};

const flashOf = (
  analysis: Analysis,
  target: Element,
  pseudo: string | null = null
): Flash | null => {
  if (
    Math.max(analysis.pairs, analysis.red) < MIN_PAIRS ||
    !isShown(target, pseudo)
  ) {
    return null;
  }

  const spot = spotOf(target, pseudo);
  const box = clipBox(target, pseudo, spot);
  const sunk = pseudo === null ? "clear" : sunkBy(target, spot);

  if (!box || sunk === "hidden") {
    return null;
  }

  return {
    analysis: sunk === "partly" ? { ...analysis, exact: false } : analysis,
    area: Math.round(box.width * box.height),
    field: fieldShare(box),
    measured: spot.measured,
    where: `${describe(target)}${pseudo ?? ""}`,
  };
};

const findingOf = (flash: Flash, ctx: LiveContext): Finding | null => {
  const large = flash.field > FIELD_AREA;
  const { analysis } = flash;

  if (!large && ctx.target !== "aaa") {
    return null;
  }

  const general = analysis.pairs >= MIN_PAIRS;
  const data = {
    area: flash.area,
    kind: general ? "general" : "red",
    rate: general ? analysis.pairs : analysis.red,
    where: flash.where,
  };
  const sc = large ? {} : ({ level: "aaa", wcag: "2.3.2" } as const);

  if (!analysis.exact || (large && !flash.measured)) {
    return {
      ...sc,
      data,
      reason: analysis.exact ? SIZE_REASON : MEASURE_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  return { ...sc, data, rule: RULE_ID, tier: "certain" };
};

const outranks = (flash: Flash, other: Flash | undefined): boolean => {
  if (other === undefined) {
    return true;
  }

  const large = Number(flash.field > FIELD_AREA);
  const bigger = large - Number(other.field > FIELD_AREA);
  const surer =
    Number(flash.analysis.exact && flash.measured) -
    Number(other.analysis.exact && other.measured);

  return (bigger || surer || flash.area - other.area) > 0;
};

const watch = (ctx: LiveContext): (() => void) => {
  const cache = new WeakMap<Animation, Analysis | null>();
  const reported = new Map<Element, string>();
  const shifts = new Map<Element, Shift[]>();
  let timer = 0;
  let inputTimer = 0;
  let shiftTimer = 0;

  const cached = (
    animation: Animation,
    effect: KeyframeEffect,
    target: Element
  ): Analysis | null => {
    if (!cache.has(animation)) {
      cache.set(animation, analysisOf(animation, effect, target));
    }

    return cache.get(animation) ?? null;
  };

  const shiftFlash = (el: Element, now: number): Flash | null => {
    const list = (shifts.get(el) ?? []).filter(
      (shift) => now - shift.at <= SHIFT_KEEP_MS
    );

    if (list.length === 0) {
      shifts.delete(el);

      return null;
    }

    shifts.set(el, list);

    const backdrop = backdropOf(el);
    const style = getComputedStyle(el);
    const exact =
      backdrop !== null &&
      style.backgroundImage === "none" &&
      style.filter === "none" &&
      list.every((shift) => shift.exact) &&
      list.some((shift) => (shift.from.bg?.a ?? 0) > 0);
    const samples = looksOf(list, now).map(({ frame, t }) => {
      const color = exact && backdrop !== null ? paint(frame, backdrop) : null;

      return { color, t, v: color ? luminance(color) : proxyOf(frame) };
    });
    const swings = swingsOf(samples).filter(
      (swing) => !exact || swing.low < DARK
    );
    const analysis = {
      exact,
      pairs: pairsIn(swings),
      red: exact ? pairsIn(redSwings(samples)) : 0,
    };

    return flashOf(analysis, el);
  };

  const collect = (): Map<Element, Flash> => {
    const found = new Map<Element, Flash>();
    const own = new Set<Element>();

    for (const animation of DOC.getAnimations(ctx.doc)) {
      const { effect } = animation;

      if (!(effect instanceof KeyframeEffect)) {
        continue;
      }

      const { target } = effect;

      if (
        target === null ||
        animation.playState !== "running" ||
        "transitionProperty" in animation ||
        ctx.isOwn(target) ||
        isInert(target)
      ) {
        continue;
      }

      const analysis = cached(animation, effect, target);
      const flash = analysis
        ? flashOf(analysis, target, effect.pseudoElement)
        : null;

      if (flash && effect.pseudoElement === null) {
        own.add(target);
      }

      if (flash && outranks(flash, found.get(target))) {
        found.set(target, flash);
      }
    }

    const now = clock();

    for (const el of shifts.keys()) {
      const flash = own.has(el) ? null : shiftFlash(el, now);

      if (flash && outranks(flash, found.get(el))) {
        found.set(el, flash);
      }
    }

    return found;
  };

  const scan = ctx.guard((): void => {
    timer = 0;

    const found = collect();
    const next = new Map<Element, Finding>();

    for (const [el, flash] of found) {
      const finding = findingOf(flash, ctx);

      if (finding) {
        next.set(el, finding);
      }
    }

    for (const el of reported.keys()) {
      if (!next.has(el)) {
        reported.delete(el);
        ctx.report(el, RULE_ID, null);
      }
    }

    for (const [el, finding] of next) {
      const signature = `${finding.tier}:${finding.wcag ?? ""}`;

      if (reported.get(el) !== signature) {
        reported.set(el, signature);
        ctx.report(el, RULE_ID, finding);
      }
    }
  });

  const later = ctx.guard((): void => {
    if (timer === 0) {
      timer = ctx.win.setTimeout(scan, 0);
    }
  });

  const clock = (): number =>
    Number(DOC.timeline(ctx.doc).currentTime ?? performance.now());

  const lumaTarget = ({
    propertyName,
    pseudoElement,
    target,
  }: TransitionEvent) =>
    target instanceof Element &&
    pseudoElement === "" &&
    LUMA_PROPERTIES.has(propertyName) &&
    !ctx.isOwn(target)
      ? target
      : null;

  const onCut = ctx.guard((event: TransitionEvent): void => {
    const target = lumaTarget(event);
    const shift = target
      ? shifts
          .get(target)
          ?.findLast(({ property }) => property === event.propertyName)
      : undefined;

    if (shift?.open === true) {
      const share = progressOf(shift.pace, event.elapsedTime * WINDOW_MS);

      shift.end = Math.max(shift.at, clock());
      shift.last = between(shift.from, shift.last, share);
      shift.open = false;
    }

    later();
  });

  const onShift = ctx.guard((event: TransitionEvent): void => {
    const target = lumaTarget(event);

    if (target === null) {
      return;
    }

    const transition = target
      .getAnimations()
      .find(
        (animation) =>
          "transitionProperty" in animation &&
          animation.transitionProperty === event.propertyName
      );
    const effect = transition?.effect;

    if (!(effect instanceof KeyframeEffect)) {
      return;
    }

    const style = getComputedStyle(target);
    const frames = framesOf(effect.getKeyframes(), style);
    const { delay = 0, duration, easing = "linear" } = effect.getTiming();
    const pace = { delay, duration: Number(duration) || 0, easing };
    const [from, to] = frames;
    const list = shifts.get(target) ?? [];

    if (from && to) {
      const at = clock();

      list.push({
        at,
        end: at + pace.delay + pace.duration,
        exact: EXACT_PROPERTIES.has(event.propertyName),
        from,
        last: to,
        open: true,
        pace,
        property: event.propertyName,
        seen: seenIn(style),
      });

      shifts.set(target, list);
      later();
      ctx.win.clearTimeout(shiftTimer);
      shiftTimer = ctx.win.setTimeout(later, SHIFT_KEEP_MS + WINDOW_MS / 10);
    }
  });

  const onInput = ctx.guard((event: Event): void => {
    if (event.isTrusted && inputTimer === 0) {
      inputTimer = ctx.win.setTimeout(() => {
        inputTimer = 0;
        later();
      }, INPUT_SCAN_MS);
    }
  });

  for (const type of RECHECK_EVENTS) {
    DOC.addEventListener(ctx.doc, type, later, { capture: true });
  }

  DOC.addEventListener(ctx.doc, "transitionrun", onShift, { capture: true });
  DOC.addEventListener(ctx.doc, "transitioncancel", onCut, { capture: true });

  DOC.addEventListener(ctx.doc, "pointerdown", onInput, {
    capture: true,
    passive: true,
  });

  DOC.addEventListener(ctx.doc, "keydown", onInput, {
    capture: true,
    passive: true,
  });

  timer = ctx.win.setTimeout(scan, FIRST_SCAN_MS);

  return () => {
    ctx.win.clearTimeout(timer);
    ctx.win.clearTimeout(inputTimer);
    ctx.win.clearTimeout(shiftTimer);

    for (const type of RECHECK_EVENTS) {
      DOC.removeEventListener(ctx.doc, type, later, { capture: true });
    }

    DOC.removeEventListener(ctx.doc, "transitionrun", onShift, {
      capture: true,
    });

    DOC.removeEventListener(ctx.doc, "transitioncancel", onCut, {
      capture: true,
    });

    DOC.removeEventListener(ctx.doc, "pointerdown", onInput, { capture: true });

    DOC.removeEventListener(ctx.doc, "keydown", onInput, { capture: true });

    reported.clear();
    shifts.clear();
  };
};

const headline = (issue: Issue): string =>
  issue.data?.kind === "red"
    ? "red flashes more than 3 times a second"
    : "flashes more than 3 times a second";

const value = (issue: Issue): string => `${issue.data?.rate} flashes/s`;

const fix = (): Fix => ({
  text: "slow it to 3 flashes a second or fewer, make the change in brightness smaller, or shrink the flashing area",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["element", String(issue.data?.where)],
    ["rate", `${issue.data?.rate} flashes a second`],
    [
      "visible area",
      `${issue.reason === SIZE_REASON ? "up to " : ""}${issue.data?.area} px²`,
    ],
  ],
});

const lineOf = (issue: Issue): string => {
  if (issue.reason === SIZE_REASON) {
    return "Its flashing area can't be measured";
  }

  if (issue.tier === "review") {
    return "Its brightness change can't be measured";
  }

  return issue.data?.kind === "red"
    ? "The riskiest kind of flash"
    : "Can trigger seizures";
};

const card = (issue: Issue): CardCopy => ({
  line: lineOf(issue),
  sheet: [note("slow it or shrink the area")],
});

const flashes: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Flashes?",
    family: "motion",
    help: "content that flashes more than 3 times a second can cause seizures. large or bright flashes are the most dangerous.",
    id: RULE_ID,
    label: "flashes",
    level: "a",
    source: "WCAG 2.2",
    tier: "certain",
    title: "content flashes too fast",
    wcag: "2.3.1",
  },
  scope: "live",
  value,
  watch,
};

export { FIRST_SCAN_MS, flashes, WINDOW_MS };
