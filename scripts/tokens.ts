import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

type Vec3 = readonly [number, number, number];

type Matrix = readonly [Vec3, Vec3, Vec3];

type Value = { hex: string; p3: string };

const PACKAGE = path.resolve(import.meta.dirname, "..", "packages", "pomitka");
const SOURCE = path.join(PACKAGE, "design", "tokens.css");
const UI = path.join(PACKAGE, "src", "ui");
const OUT = path.join(UI, "token-data.ts");
const USE =
  /--(?:color|text|leading|tracking|font-weight|measure)-[a-z0-9-]+/gu;
const SAME_IN_DARK: ReadonlySet<string> = new Set<string>([
  "--color-shade-4",
  "--color-shade-6",
  "--color-shade-8",
  "--color-shade-10",
  "--color-shade-12",
  "--color-shade-16",
  "--color-shade-24",
  "--color-tile-top",
  "--color-tile-bottom",
  "--color-tile-rim-top",
  "--color-tile-rim-middle",
  "--color-tile-rim-bottom",
  "--color-tile-mark-top",
  "--color-tile-mark-bottom",
  "--color-tile-mark-hover",
]);
const COLOR_PREFIX = "--color-";
const DARK_PREFIX = "--color-dark-";
const JND = 0.02;
const EPSILON = 0.0001;

const P3_TO_XYZ: Matrix = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];
const SRGB_TO_XYZ: Matrix = [
  [0.41239079926595934, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496606],
];
const XYZ_TO_SRGB: Matrix = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];
const XYZ_TO_LMS: Matrix = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_TO_OKLAB: Matrix = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.4285922420485799, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.808675754873059],
];

const multiply = (m: Matrix, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

const invert = (m: Matrix): Matrix => {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const x = e * i - f * h;
  const y = f * g - d * i;
  const z = d * h - e * g;
  const det = a * x + b * y + c * z;

  return [
    [x / det, (c * h - b * i) / det, (b * f - c * e) / det],
    [y / det, (a * i - c * g) / det, (c * d - a * f) / det],
    [z / det, (b * g - a * h) / det, (a * e - b * d) / det],
  ];
};

const LMS_TO_XYZ = invert(XYZ_TO_LMS);
const OKLAB_TO_LMS = invert(LMS_TO_OKLAB);

const map = (v: Vec3, fn: (n: number) => number): Vec3 => [
  fn(v[0]),
  fn(v[1]),
  fn(v[2]),
];

const toLinear = (c: number): number =>
  Math.abs(c) <= 0.04045
    ? c / 12.92
    : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4;

const toGamma = (c: number): number =>
  Math.abs(c) <= 0.0031308
    ? c * 12.92
    : Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055);

const oklabOfXyz = (xyz: Vec3): Vec3 =>
  multiply(LMS_TO_OKLAB, map(multiply(XYZ_TO_LMS, xyz), Math.cbrt));

const srgbOfOklab = (lab: Vec3): Vec3 =>
  map(
    multiply(
      XYZ_TO_SRGB,
      multiply(
        LMS_TO_XYZ,
        map(multiply(OKLAB_TO_LMS, lab), (n) => n ** 3)
      )
    ),
    toGamma
  );

const oklabOfSrgb = (rgb: Vec3): Vec3 =>
  oklabOfXyz(multiply(SRGB_TO_XYZ, map(rgb, toLinear)));

const inside = (rgb: Vec3): boolean =>
  rgb.every((c) => c >= -1e-6 && c <= 1 + 1e-6);

const clip = (rgb: Vec3): Vec3 => map(rgb, (c) => Math.min(1, Math.max(0, c)));

const deltaE = (a: Vec3, b: Vec3): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const gamutMap = (p3: Vec3): Vec3 => {
  const origin = oklabOfXyz(multiply(P3_TO_XYZ, map(p3, toLinear)));
  const [lightness, a, b] = origin;

  if (lightness >= 1) {
    return [1, 1, 1];
  }

  if (lightness <= 0) {
    return [0, 0, 0];
  }

  const direct = srgbOfOklab(origin);

  if (inside(direct)) {
    return clip(direct);
  }

  let clipped = clip(direct);

  if (deltaE(oklabOfSrgb(clipped), origin) < JND) {
    return clipped;
  }

  const hue = Math.atan2(b, a);
  let low = 0;
  let high = Math.hypot(a, b);
  let lowInGamut = true;

  while (high - low > EPSILON) {
    const chroma = (low + high) / 2;
    const current: Vec3 = [
      lightness,
      chroma * Math.cos(hue),
      chroma * Math.sin(hue),
    ];
    const rgb = srgbOfOklab(current);

    if (lowInGamut && inside(rgb)) {
      low = chroma;
    } else {
      clipped = clip(rgb);

      const error = deltaE(oklabOfSrgb(clipped), current);

      if (error < JND) {
        if (JND - error < EPSILON) {
          return clipped;
        }

        lowInGamut = false;
        low = chroma;
      } else {
        high = chroma;
      }
    }
  }

  return clipped;
};

const hexOf = (rgb: Vec3): string =>
  `#${rgb
    .map((c) =>
      Math.round(Math.min(1, Math.max(0, c)) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;

const readTokens = (css: string): Map<string, string> =>
  new Map(
    [...css.matchAll(/^\s*(?<name>--[a-z0-9-]+):\s*(?<value>.+?);\s*$/gmu)].map(
      (match) => [match.groups?.name ?? "", match.groups?.value ?? ""]
    )
  );

const sourcesOf = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith(".ts") &&
        path.join(entry.parentPath, entry.name) !== OUT
    )
    .map((entry) => path.join(entry.parentPath, entry.name));

const usedNames = (files: readonly string[]): string[] => {
  const names = new Set<string>();

  for (const file of files) {
    for (const match of readFileSync(file, "utf-8").matchAll(USE)) {
      names.add(match[0]);
    }
  }

  return [...names].toSorted();
};

const follow = (tokens: ReadonlyMap<string, string>, name: string): string => {
  let value = tokens.get(name);

  for (
    let hops = 0;
    value?.startsWith("var(") === true && hops < 8;
    hops += 1
  ) {
    const next = /^var\((?<name>--[a-z0-9-]+)\)$/u.exec(value)?.groups?.name;

    if (next === undefined) {
      throw new Error(`${name}: can't follow ${value}, use a bare var(--name)`);
    }

    value = tokens.get(next);
  }

  if (value === undefined) {
    throw new Error(`${name} is not in design/tokens.css`);
  }

  return value;
};

const colorOf = (raw: string): Value => {
  const p3 =
    /^color\(display-p3 (?<r>[\d.]+) (?<g>[\d.]+) (?<b>[\d.]+)\)$/u.exec(
      raw
    )?.groups;

  if (p3 === undefined) {
    const hex = raw.toLowerCase();

    if (/^#[0-9a-f]{6}$/u.test(hex)) {
      return { hex, p3: "" };
    }

    if (/^#[0-9a-f]{3}$/u.test(hex)) {
      return { hex: hex.replaceAll(/[0-9a-f]/gu, "$&$&"), p3: "" };
    }

    const alpha = /^rgb\((?<rgb>\d+ \d+ \d+) \/ (?<alpha>[\d.]+)%\)$/u.exec(
      raw
    )?.groups;

    if (alpha === undefined) {
      throw new Error(
        `can't read ${raw}: tokens are #rrggbb, color(display-p3 r g b) or rgb(r g b / n%)`
      );
    }

    return { hex: `rgb(${alpha.rgb ?? ""}/${alpha.alpha ?? ""}%)`, p3: "" };
  }

  const channels: Vec3 = [Number(p3.r), Number(p3.g), Number(p3.b)];

  return { hex: hexOf(gamutMap(channels)), p3: channels.join(" ") };
};

const darkOf = (tokens: ReadonlyMap<string, string>, name: string): Value => {
  const dark = name.replace(COLOR_PREFIX, DARK_PREFIX);

  if (tokens.has(dark)) {
    return colorOf(follow(tokens, dark));
  }

  if (!SAME_IN_DARK.has(name)) {
    throw new Error(
      `${name} has no ${dark} in design/tokens.css; add the twin in Paper or list ${name} in SAME_IN_DARK`
    );
  }

  return colorOf(follow(tokens, name));
};

const render = (css: string, files: readonly string[]): string => {
  const tokens = readTokens(css);
  const used = usedNames(files);
  const colors: string[] = [];
  const rest: string[] = [];

  for (const name of used) {
    if (!tokens.has(name)) {
      throw new Error(`${name} is not in design/tokens.css`);
    }

    if (!name.startsWith(COLOR_PREFIX)) {
      rest.push(`${name}:${follow(tokens, name)};`);
      continue;
    }

    const inverse = name.startsWith(DARK_PREFIX);
    const light = colorOf(follow(tokens, name));
    const night = inverse
      ? colorOf(follow(tokens, name.replace(DARK_PREFIX, COLOR_PREFIX)))
      : darkOf(tokens, name);

    colors.push(
      [
        name.slice(COLOR_PREFIX.length),
        light.hex,
        light.p3,
        night.hex,
        night.p3,
      ].join(",")
    );
  }

  const roles = used.filter((name) => name.startsWith(COLOR_PREFIX));

  return [
    `type Role =${roles.length === 0 ? " never" : roles.map((name) => `\n  | "${name}"`).join("")};`,
    "",
    `const COLOR_DATA = ${JSON.stringify(colors.join(";"))};`,
    "",
    `const TYPE_CSS = ${JSON.stringify(rest.join(""))};`,
    "",
    "export type { Role };",
    "export { COLOR_DATA, TYPE_CSS };",
    "",
  ].join("\n");
};

const build = (): string =>
  render(readFileSync(SOURCE, "utf-8"), sourcesOf(UI));

export { OUT, build, gamutMap, hexOf };
