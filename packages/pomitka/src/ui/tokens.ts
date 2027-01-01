import { DOC } from "../core/doc";
import { hasPrefix } from "../core/native";
import { MONO_STACK, SANS_STACK } from "./fonts";
import { COLOR_DATA, TYPE_CSS } from "./token-data";
import type { Role } from "./token-data";

type Theme = "light" | "dark";

type Entry = readonly [string, string, string, string, string];

const P3_QUERY = "(color-gamut: p3)";
const COLORS: readonly Entry[] = COLOR_DATA.split(";").map((row) => {
  const [name = "", lightHex = "", lightP3 = "", darkHex = "", darkP3 = ""] =
    row.split(",");

  return [`--color-${name}`, lightHex, lightP3, darkHex, darkP3];
});
const FONTS = `--font-sans:${SANS_STACK};--font-mono:${MONO_STACK};`;
const BY_ROLE: ReadonlyMap<string, Entry> = new Map(
  COLORS.map((entry) => [entry[0], entry])
);

const pick = (entry: Entry, dark: boolean, wide: boolean): string => {
  const [, lightHex, lightP3, darkHex, darkP3] = entry;
  const p3 = dark ? darkP3 : lightP3;

  if (wide && p3 !== "") {
    return `color(display-p3 ${p3})`;
  }

  return dark ? darkHex : lightHex;
};

const declarations = (
  entries: readonly Entry[],
  dark: boolean,
  wide: boolean
): string =>
  entries.map((entry) => `${entry[0]}:${pick(entry, dark, wide)};`).join("");

const DARK = COLORS.filter(
  ([, lightHex, lightP3, darkHex, darkP3]) =>
    lightHex !== darkHex || lightP3 !== darkP3
);

const tokenCss = (scope: string, wide: boolean): string =>
  `${scope}{${FONTS}${TYPE_CSS}${declarations(COLORS, false, wide)}}${scope}[data-theme="dark"]{${declarations(DARK, true, wide)}}`;

const withAlpha = (value: string, alpha: number): string => {
  if (alpha === 1) {
    return value;
  }

  if (hasPrefix(value, "color(")) {
    return `${value.slice(0, -1)} / ${alpha})`;
  }

  const rgba = /^rgb\((?<rgb>[\d ]+)\/(?<alpha>[\d.]+)%\)$/u.exec(
    value
  )?.groups;

  if (rgba !== undefined) {
    return `rgb(${rgba.rgb ?? ""}/ ${(Number(rgba.alpha) * alpha) / 100})`;
  }

  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(value.slice(start, start + 2), 16)
  );

  return `rgb(${red} ${green} ${blue} / ${alpha})`;
};

const colorOf = (
  role: Role,
  theme: Theme,
  wide: boolean,
  alpha = 1
): string => {
  const entry = BY_ROLE.get(role);

  return entry === undefined
    ? "transparent"
    : withAlpha(pick(entry, theme === "dark", wide), alpha);
};

const wideGamut = (): boolean => {
  try {
    return (
      CSS.supports("color", "color(display-p3 0 0 0)") &&
      matchMedia(P3_QUERY).matches
    );
  } catch {
    return false;
  }
};

const watchGamut = (onChange: (wide: boolean) => void): (() => void) => {
  const query = matchMedia(P3_QUERY);

  const listener = () => {
    onChange(wideGamut());
  };

  query.addEventListener("change", listener);

  return () => {
    query.removeEventListener("change", listener);
  };
};

const wideCanvas = (): boolean => {
  if (!wideGamut()) {
    return false;
  }

  const ctx = DOC.createElement(document, "canvas").getContext("2d", {
    colorSpace: "display-p3",
  });

  return (
    ctx !== null &&
    typeof ctx.getContextAttributes === "function" &&
    ctx.getContextAttributes().colorSpace === "display-p3"
  );
};

export type { Theme };
export { COLORS, colorOf, tokenCss, watchGamut, wideCanvas, wideGamut };
