import { h } from "./dom";
import { BASE, EASE, FADE_OUT, FAST, GROW, LAYOUT, SHRINK } from "./metrics";
import { calm, fades } from "./motion";

type Line = { top: number; height: number };

type Snapshot = {
  card: HTMLElement;
  height: number;
  scroll: number;
  copy: HTMLElement;
  marks: Map<Element, Line>;
};

const insideAnswer = (node: Element): boolean =>
  (node.parentElement?.closest(".answer") ?? null) !== null;

const bodyOf = (card: Element): HTMLElement | null =>
  card.querySelector<HTMLElement>(":scope > .card-body");

const partsOf = (card: Element): Element[] =>
  [...card.querySelectorAll(":scope > .card-body, :scope > .card-foot")]
    .flatMap((node) => [node, ...node.querySelectorAll("*")])
    .filter((node) => !insideAnswer(node));

const marksOf = (card: Element): Map<Element, Line> => {
  const origin = card.getBoundingClientRect().top;

  return new Map(
    partsOf(card).map((node) => {
      const box = node.getBoundingClientRect();

      return [node, { height: box.height, top: box.top - origin }];
    })
  );
};

const clear = (card: Element): void => {
  for (const node of card.querySelectorAll(
    ":scope > .swap-copy, :scope > .swap-veil"
  )) {
    node.remove();
  }
};

const copyOf = (card: HTMLElement): HTMLElement => {
  const copy = card.cloneNode(true);

  if (!(copy instanceof HTMLElement)) {
    return h("div");
  }

  for (const node of copy.querySelectorAll("[data-key], [data-act], [id]")) {
    if (node instanceof HTMLElement || node instanceof SVGElement) {
      delete node.dataset.key;
      delete node.dataset.act;
    }

    node.removeAttribute("id");
  }

  delete copy.dataset.key;
  copy.removeAttribute("role");
  copy.removeAttribute("aria-label");
  copy.removeAttribute("style");
  copy.className = "card swap-copy";
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");

  return copy;
};

const snapshotOf = (card: Element | null): Snapshot | null => {
  if (!(card instanceof HTMLElement)) {
    return null;
  }

  clear(card);

  return {
    card,
    copy: copyOf(card),
    height: card.getBoundingClientRect().height,
    marks: marksOf(card),
    scroll: bodyOf(card)?.scrollTop ?? 0,
  };
};

const firstChange = (
  before: Snapshot,
  after: Map<Element, Line>
): number | null => {
  let first = Infinity;

  for (const [node, old] of before.marks) {
    const now = after.get(node);

    if (now === undefined || Math.abs(now.top - old.top) >= 0.5) {
      first = Math.min(first, old.top, now?.top ?? Infinity);
    }
  }

  for (const [node, now] of after) {
    if (!before.marks.has(node)) {
      first = Math.min(first, now.top);
    }
  }

  const body = [...after.keys()].find((node) =>
    node.classList.contains("card-body")
  );
  const floor = body === undefined ? 0 : (after.get(body)?.top ?? 0);

  return Number.isFinite(first) ? Math.floor(Math.max(first, floor)) : null;
};

const overlayCopy = (
  card: HTMLElement,
  before: Snapshot,
  from: number
): HTMLElement => {
  const { copy } = before;

  copy.style.height = `${before.height}px`;
  copy.style.clipPath = `inset(${from}px 0 0 0)`;
  card.append(copy);

  const body = copy.querySelector(".card-body");

  if (body) {
    body.scrollTop = before.scroll;
  }

  return copy;
};

const playSwap = (
  card: Element | null,
  before: Snapshot | null,
  settled: () => void
): void => {
  if (
    before === null ||
    card !== before.card ||
    !(card instanceof HTMLElement) ||
    !fades(card)
  ) {
    return;
  }

  const from = firstChange(before, marksOf(card));
  const { height } = card.getBoundingClientRect();

  if (from === null) {
    return;
  }

  const still = calm();
  const token = String(performance.now());
  const motions: Animation[] = [];

  card.dataset.swapping = token;

  const copy = overlayCopy(card, before, from);

  motions.push(
    copy.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: FAST,
      easing: FADE_OUT,
      fill: "forwards",
    })
  );

  const veil = still
    ? null
    : h("div", { "aria-hidden": "true", class: "swap-veil" });

  if (veil) {
    veil.style.top = `${from}px`;
    copy.before(veil);

    motions.push(
      card.animate(
        [{ height: `${before.height}px` }, { height: `${height}px` }],
        { duration: height > before.height ? GROW : SHRINK, easing: LAYOUT }
      ),
      veil.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: BASE,
        easing: EASE,
        fill: "both",
      })
    );
  }

  let left = motions.length;

  const end = (): void => {
    left -= 1;

    if (left > 0 || card.dataset.swapping !== token) {
      return;
    }

    delete card.dataset.swapping;
    copy.remove();
    veil?.remove();
    settled();
  };

  for (const motion of motions) {
    motion.addEventListener("finish", end);
    motion.addEventListener("cancel", end);
  }
};

export type { Snapshot };
export { playSwap, snapshotOf };
