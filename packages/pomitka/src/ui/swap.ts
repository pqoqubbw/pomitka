import { h } from "./dom";
import { moving } from "./motion";

type Mark = { top: number; height: number };

type Snapshot = {
  card: HTMLElement;
  height: number;
  scroll: number;
  copy: HTMLElement;
  marks: Map<Element, Mark>;
};

const GROW_MS = 260;
const SHRINK_MS = 220;
const OUT_MS = 90;
const IN_MS = 200;
const IN_DELAY_MS = 50;
const EASE = "cubic-bezier(0.19, 1, 0.22, 1)";

const insideLine = (node: Element): boolean =>
  (node.parentElement?.closest(".answer") ?? null) !== null;

const bodyOf = (card: Element): HTMLElement | null =>
  card.querySelector<HTMLElement>(":scope > .card-body");

const partsOf = (card: Element): Element[] =>
  [...card.querySelectorAll(":scope > .card-body, :scope > .card-foot")]
    .flatMap((node) => [node, ...node.querySelectorAll("*")])
    .filter((node) => !insideLine(node));

const marksOf = (card: Element): Map<Element, Mark> => {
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
  delete copy.dataset.panel;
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
  after: Map<Element, Mark>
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

const layer = (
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
    !moving(card)
  ) {
    return;
  }

  const from = firstChange(before, marksOf(card));
  const { height } = card.getBoundingClientRect();

  if (from === null) {
    return;
  }

  const token = String(performance.now());
  const veil = h("div", { "aria-hidden": "true", class: "swap-veil" });

  veil.style.top = `${from}px`;
  card.dataset.swapping = token;
  card.append(veil);

  const copy = layer(card, before, from);
  const grows = height > before.height;
  const resize = card.animate(
    [{ height: `${before.height}px` }, { height: `${height}px` }],
    { duration: grows ? GROW_MS : SHRINK_MS, easing: EASE }
  );

  copy.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: OUT_MS,
    easing: "ease-out",
    fill: "forwards",
  });

  const reveal = veil.animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: IN_DELAY_MS,
    duration: IN_MS,
    easing: "ease-out",
    fill: "both",
  });

  let left = 2;

  const end = (): void => {
    left -= 1;

    if (left > 0 || card.dataset.swapping !== token) {
      return;
    }

    delete card.dataset.swapping;
    copy.remove();
    veil.remove();
    settled();
  };

  for (const motion of [resize, reveal]) {
    motion.addEventListener("finish", end);
    motion.addEventListener("cancel", end);
  }
};

export type { Snapshot };
export { playSwap, snapshotOf };
