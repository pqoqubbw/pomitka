import { WIN } from "../core/win";
import { RING_OFF } from "./chips/ring";

type Edges = { top: number; bottom: number; left: number; inner?: number };

type Side = "above" | "below" | "inside";

type Fit = { above: boolean; room: number; side: Side };

const CARD_GAP = 8;
const EDGE = 8;
const CARD_MIN = 160;

type Anchor = { top: number; bottom: number; inner?: number; floor?: number };

const insideTop = (box: Anchor): number =>
  Math.max(box.floor ?? EDGE, (box.inner ?? box.top) + RING_OFF + CARD_GAP);

const sideOf = (box: Edges, height: number): Side => {
  const under = WIN.innerHeight - EDGE - (box.bottom + RING_OFF + CARD_GAP);
  const over = box.top - RING_OFF - CARD_GAP - EDGE;
  const start = insideTop(box);
  const within = WIN.innerHeight - EDGE - start;

  if (height <= under) {
    return "below";
  }

  if (height <= over) {
    return "above";
  }

  if (
    box.bottom > WIN.innerHeight &&
    within > Math.max(under, over, CARD_MIN)
  ) {
    return "inside";
  }

  return over > under ? "above" : "below";
};

const ROOM: Record<Side, (box: Edges) => number> = {
  above: (box) => box.top - RING_OFF - CARD_GAP - EDGE,
  below: (box) => WIN.innerHeight - EDGE - (box.bottom + RING_OFF + CARD_GAP),
  inside: (box) => WIN.innerHeight - EDGE - insideTop(box),
};

const roomless = (box: Edges): boolean =>
  Math.max(ROOM.above(box), ROOM.below(box)) < CARD_MIN;

const cardFit = (box: Edges, height: number, last: Side | null = null): Fit => {
  const side = last ?? sideOf(box, height);

  return {
    above: side === "above",
    room: Math.max(CARD_MIN, ROOM[side](box)),
    side,
  };
};

const cardTop = (box: Anchor, side: Side, height = 0): number => {
  if (side === "inside") {
    return insideTop(box);
  }

  return side === "above"
    ? box.top - RING_OFF - CARD_GAP - height
    : box.bottom + RING_OFF + CARD_GAP;
};

const cardLeft = (box: Edges, width: number): number =>
  Math.max(EDGE, Math.min(box.left - RING_OFF, WIN.innerWidth - width - EDGE));

const clearOf = (card: DOMRect, panel: DOMRect | null): number => {
  if (
    panel === null ||
    panel.width === 0 ||
    card.right <= panel.left - EDGE ||
    card.left >= panel.right + EDGE ||
    card.bottom <= panel.top - EDGE ||
    card.top >= panel.bottom + EDGE
  ) {
    return 0;
  }

  const onLeft = panel.left + panel.width / 2 < WIN.innerWidth / 2;
  const shift = onLeft
    ? panel.right + EDGE - card.left
    : panel.left - EDGE - card.right;
  const fits = onLeft
    ? card.right + shift <= WIN.innerWidth - EDGE
    : card.left + shift >= EDGE;

  return fits ? shift : 0;
};

const unclamp = (card: HTMLElement): number => {
  card.style.removeProperty("--card-max");
  card.style.removeProperty("--card-scroll");

  return card.offsetHeight;
};

const clamp = (card: HTMLElement, natural: number, room: number): number => {
  if (natural <= room) {
    return natural;
  }

  const height = Math.floor(room);

  card.style.setProperty("--card-max", `${height}px`);
  card.style.setProperty("--card-scroll", "auto");

  return height;
};

const clampCard = (card: HTMLElement, room: number): number =>
  clamp(card, unclamp(card), room);

const cardMax = (
  card: HTMLElement,
  box: Edges,
  last: Side | null = null
): Fit & { height: number } => {
  const natural = unclamp(card);
  const fit = cardFit(box, natural, last);

  return { ...fit, height: clamp(card, natural, fit.room) };
};

export type { Side };
export { EDGE, cardLeft, cardMax, cardTop, clampCard, clearOf, roomless };
