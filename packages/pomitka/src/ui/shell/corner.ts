import { hasPrefix, hasSuffix } from "../../core/native";
import { WIN } from "../../core/win";
import { BADGE, BADGE_EDGE, BADGE_STACK } from "../metrics";
import type { Corner } from "./types";

type Side = { readonly x: "left" | "right"; readonly y: "top" | "bottom" };

const cornerOf = (side: Side): Corner => `${side.y}-${side.x}`;

const CORNERS: readonly Corner[] = (["top", "bottom"] as const).flatMap((y) =>
  (["left", "right"] as const).map((x) => cornerOf({ x, y }))
);

const DEFAULT_CORNER: Corner = cornerOf({ x: "right", y: "bottom" });

const isCorner = (value: unknown): value is Corner =>
  CORNERS.some((corner) => corner === value);

const sideOf = (corner: Corner): Side => ({
  x: hasSuffix(corner, "left") ? "left" : "right",
  y: hasPrefix(corner, "top") ? "top" : "bottom",
});

const nearest = (
  x: number,
  y: number,
  width: number = WIN.innerWidth,
  height: number = WIN.innerHeight
): Corner =>
  cornerOf({
    x: x < width / 2 ? "left" : "right",
    y: y < height / 2 ? "top" : "bottom",
  });

const neighbor = (corner: Corner, key: string): Corner => {
  const side = sideOf(corner);

  if (key === "ArrowLeft" || key === "ArrowRight") {
    return cornerOf({ ...side, x: key === "ArrowLeft" ? "left" : "right" });
  }

  if (key === "ArrowUp" || key === "ArrowDown") {
    return cornerOf({ ...side, y: key === "ArrowUp" ? "top" : "bottom" });
  }

  return corner;
};

const anchorCss = (selector: string): string =>
  CORNERS.map((corner) => {
    const { x, y } = sideOf(corner);
    const originX =
      x === "left" ? `${BADGE / 2}px` : `calc(100% - ${BADGE / 2}px)`;
    const originY =
      y === "top"
        ? `${-BADGE_EDGE - BADGE / 2}px`
        : `calc(100% + ${BADGE_EDGE + BADGE / 2}px)`;

    return `.ui[data-corner="${corner}"] ${selector}{${x}:${BADGE_EDGE}px;${y}:${BADGE_STACK}px;transform-origin:${originX} ${originY}}@supports (right:round(1px,1px)){.ui[data-corner="${corner}"] ${selector}{${x}:round(${BADGE_EDGE}px,var(--dp));${y}:round(${BADGE_STACK}px,var(--dp))}}`;
  }).join("");

export {
  CORNERS,
  DEFAULT_CORNER,
  anchorCss,
  isCorner,
  nearest,
  neighbor,
  sideOf,
};
