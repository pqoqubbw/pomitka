import { flatParentOf } from "./el";
import { indexIn } from "./epoch";

const PINS: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const pinHolder = (el: Element): Element | null =>
  indexIn("contrast:pin-holder", el, () => {
    for (let at: Element | null = el; at; at = flatParentOf(at)) {
      if (PINS.has(getComputedStyle(at).position)) {
        return at;
      }
    }

    return null;
  });

const MAX_HOLDER = 200;

const paintOf = (style: CSSStyleDeclaration): unknown[] => [
  style.backgroundColor,
  style.backgroundImage,
  style.backdropFilter,
  style.filter,
  style.maskImage,
  style.opacity,
  style.visibility,
  style.display,
];

const partOf = (node: Element): unknown[] => [
  ...paintOf(getComputedStyle(node)),
  ...["::before", "::after"].flatMap((name) => {
    const style = getComputedStyle(node, name);

    return style.content === "none" || style.content === "normal"
      ? []
      : paintOf(style);
  }),
];

const holderLook = (holder: Element): string | null =>
  indexIn("contrast:holder-look", holder, () => {
    const inside = holder.querySelectorAll("*");

    if (inside.length > MAX_HOLDER) {
      return null;
    }

    const look: unknown[] = [
      location.href,
      window.innerWidth,
      getComputedStyle(holder).position,
    ];

    for (let at: Element | null = holder; at; at = flatParentOf(at)) {
      look.push(...partOf(at));
    }

    for (const node of inside) {
      look.push(...partOf(node), getComputedStyle(node).transform);
    }

    return JSON.stringify(look);
  });

const pinLook = (el: Element): string | null => {
  const holder = pinHolder(el);
  const look = holder === null ? null : holderLook(holder);

  if (look === null) {
    return null;
  }

  const { color, fontSize, fontWeight } = getComputedStyle(el);

  return [color, fontSize, fontWeight, el.textContent, look].join("|");
};

export { pinLook };
