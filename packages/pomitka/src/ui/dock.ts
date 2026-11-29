import { RING_OFF } from "./chips/ring";

type Edges = { top: number; bottom: number; left: number };

type Fit = { above: boolean; room: number };

const CARD_GAP = 8;
const EDGE = 8;
const CARD_MIN = 160;

const cardFit = (
  box: Edges,
  height: number,
  above: boolean | null = null
): Fit => {
  const under = innerHeight - EDGE - (box.bottom + RING_OFF + CARD_GAP);
  const over = box.top - RING_OFF - CARD_GAP - EDGE;
  const up = above ?? (height > under && (height <= over || over > under));

  return { above: up, room: Math.max(CARD_MIN, up ? over : under) };
};

const cardTop = (
  box: { top: number; bottom: number },
  above: boolean,
  height = 0
): number =>
  above
    ? box.top - RING_OFF - CARD_GAP - height
    : box.bottom + RING_OFF + CARD_GAP;

const cardLeft = (box: Edges, width: number): number =>
  Math.max(EDGE, Math.min(box.left - RING_OFF, innerWidth - width - EDGE));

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

  const onLeft = panel.left + panel.width / 2 < innerWidth / 2;
  const shift = onLeft
    ? panel.right + EDGE - card.left
    : panel.left - EDGE - card.right;
  const fits = onLeft
    ? card.right + shift <= innerWidth - EDGE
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
  above: boolean | null = null
): Fit & { height: number } => {
  const natural = unclamp(card);
  const fit = cardFit(box, natural, above);

  return { ...fit, height: clamp(card, natural, fit.room) };
};

export { EDGE, cardLeft, cardMax, cardTop, clampCard, clearOf };
