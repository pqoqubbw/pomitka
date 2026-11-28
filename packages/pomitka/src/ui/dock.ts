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

const cardLeft = (box: Edges, width: number): number =>
  Math.max(EDGE, Math.min(box.left - RING_OFF, innerWidth - width - EDGE));

const cardMax = (
  card: HTMLElement,
  box: Edges,
  above: boolean | null = null
): Fit & { height: number } => {
  card.style.removeProperty("--card-max");

  const natural = card.offsetHeight;
  const fit = cardFit(box, natural, above);

  if (natural <= fit.room) {
    return { ...fit, height: natural };
  }

  const height = Math.floor(fit.room);

  card.style.setProperty("--card-max", `${height}px`);

  return { ...fit, height };
};

export { EDGE, CARD_GAP, RING_OFF, cardLeft, cardMax };
