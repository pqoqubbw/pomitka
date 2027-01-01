import { hasSuffix } from "./affix";
import { indexed } from "./native";
import { leadingNumber } from "./number";
import { freshPaint } from "./scratch";

type Rgba = { r: number; g: number; b: number; a: number };

type ParsedColor = {
  rgba: Rgba;
  outOfGamut: boolean;
  mapped?: Rgba;
  wide?: Rgba;
};

type Oklch = { l: number; c: number; h: number };

type Vec3 = readonly [number, number, number];

type Matrix = readonly [Vec3, Vec3, Vec3];

const COLOR_TOKEN: Readonly<RegExp> =
  /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\([^()]*\))*\)|transparent/gu;

const TRANSPARENT: Rgba = { a: 0, b: 0, g: 0, r: 0 };
const WHITE: Rgba = { a: 1, b: 1, g: 1, r: 1 };

const D50_TO_D65: Matrix = [
  [0.9554734527042182, -0.023098536874261423, 0.0632593086610217],
  [-0.028369706963208136, 1.0099954580058226, 0.021041398966943008],
  [0.012314001688319899, -0.020507696433477912, 1.3303659366080753],
];

const LINEAR_SRGB_TO_XYZ_D50: Matrix = [
  [0.436065742824811, 0.3851514988474296, 0.1430787457295332],
  [0.2224933515253806, 0.7168871985818657, 0.06061944989275375],
  [0.0139239759958536, 0.09708125751647895, 0.7141797408690411],
];

const XYZ_TO_LINEAR_SRGB: Matrix = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];

const LINEAR_P3_TO_XYZ: Matrix = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];

const LINEAR_A98_TO_XYZ: Matrix = [
  [573_536 / 994_567, 263_643 / 1_420_810, 187_206 / 994_567],
  [591_459 / 1_989_134, 6_239_551 / 9_945_670, 374_183 / 4_972_835],
  [53_769 / 1_989_134, 351_524 / 4_972_835, 4_929_758 / 4_972_835],
];

const LINEAR_PROPHOTO_TO_XYZ_D50: Matrix = [
  [0.7977666449006423, 0.13518129740053308, 0.03134773412839229],
  [0.2880748288194013, 0.711835234241873, 0.00008993693872564],
  [0, 0, 0.8251046025104602],
];

const LINEAR_REC2020_TO_XYZ: Matrix = [
  [63_426_534 / 99_577_255, 20_160_776 / 139_408_157, 47_086_771 / 278_816_314],
  [26_158_966 / 99_577_255, 472_592_308 / 697_040_785, 8_267_143 / 139_408_157],
  [0, 19_567_812 / 697_040_785, 295_819_943 / 278_816_314],
];

const LMS_TO_LINEAR_SRGB: Matrix = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

const OKLAB_TO_LMS: Matrix = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];

const LINEAR_SRGB_TO_LMS: Matrix = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];

const LMS_TO_OKLAB: Matrix = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];

const LUMINANCE: Vec3 = [0.2126, 0.7152, 0.0722];

const D50_WHITE: Vec3 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];

const LAB_KAPPA = 24_389 / 27;
const LAB_EPSILON = 216 / 24_389;
const LAB_SCALE = 116;
const LAB_OFFSET = 16;
const LAB_A_SCALE = 500;
const LAB_B_SCALE = 200;
const SRGB_LINEAR_EDGE = 0.04045;
const SRGB_GAMMA_EDGE = 0.0031308;
const SRGB_SLOPE = 12.92;
const SRGB_OFFSET = 0.055;
const SRGB_GAMMA = 2.4;
const GAMUT_SLACK = 0.001;
const JND = 0.02;
const MAP_EPSILON = 0.0001;
const A98_GAMMA = 563 / 256;
const PROPHOTO_GAMMA = 1.8;
const PROPHOTO_EDGE = 16 / 512;
const PROPHOTO_SLOPE = 16;
const REC2020_ALPHA = 1.09929682680944;
const REC2020_BETA = 0.018053968510807;
const REC2020_SLOPE = 4.5;
const REC2020_GAMMA = 1 / 0.45;
const REC2020_PURE_GAMMA = 2.4;
const REC2020_PROBE = "color(rec2020 0.5 0.5 0.5)";
const REC2020_PROBE_SPLIT = 130;
const CONTRAST_FLARE = 0.05;
const DEGREES = 180;
const FULL_TURN = 360;
const GRADIAN = 0.9;
const BYTE = 255;
const HEX = 16;
const PERCENT = 100;
const OK_CHROMA = 0.4;
const LAB_LIGHTNESS = 100;
const LAB_AXIS = 125;
const LCH_CHROMA = 150;
const HUE_SIXTH = 30;
const HUE_STEPS = 12;
const HUE_GREEN = 8;
const HUE_BLUE = 4;
const HALF = 0.5;

const COLOR_FUNCTION = /^(?<fn>[a-z-]+)\((?<inner>.*)\)$/u;
const COMMA = /,/gu;
const WHITESPACE = /\s+/u;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const dot = (row: Vec3, vector: Vec3): number =>
  row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2];

const multiply = (matrix: Matrix, vector: Vec3): Vec3 => [
  dot(matrix[0], vector),
  dot(matrix[1], vector),
  dot(matrix[2], vector),
];

const map3 = (vector: Vec3, fn: (value: number) => number): Vec3 => [
  fn(vector[0]),
  fn(vector[1]),
  fn(vector[2]),
];

const toLinear = (channel: number): number => {
  const abs = Math.abs(channel);
  const value =
    abs <= SRGB_LINEAR_EDGE
      ? abs / SRGB_SLOPE
      : ((abs + SRGB_OFFSET) / (1 + SRGB_OFFSET)) ** SRGB_GAMMA;

  return channel < 0 ? -value : value;
};

const signedPower = (channel: number, gamma: number): number =>
  Math.sign(channel) * Math.abs(channel) ** gamma;

const a98ToLinear = (channel: number): number =>
  signedPower(channel, A98_GAMMA);

const prophotoToLinear = (channel: number): number =>
  Math.abs(channel) <= PROPHOTO_EDGE
    ? channel / PROPHOTO_SLOPE
    : signedPower(channel, PROPHOTO_GAMMA);

const REC2020: { pure: boolean | null } = { pure: null };

const paintsPureRec2020 = (): boolean => {
  const paint = typeof document === "undefined" ? null : freshPaint();

  if (paint === null) {
    return false;
  }

  paint.fillStyle = REC2020_PROBE;
  paint.fillRect(0, 0, 1, 1);

  const [red = 0] = paint.getImageData(0, 0, 1, 1).data;

  return red > 0 && red < REC2020_PROBE_SPLIT;
};

const rec2020ToLinear = (channel: number): number => {
  const abs = Math.abs(channel);

  REC2020.pure ??= paintsPureRec2020();

  if (REC2020.pure) {
    return signedPower(channel, REC2020_PURE_GAMMA);
  }

  if (abs < REC2020_BETA * REC2020_SLOPE) {
    return channel / REC2020_SLOPE;
  }

  return (
    Math.sign(channel) *
    ((abs + REC2020_ALPHA - 1) / REC2020_ALPHA) ** REC2020_GAMMA
  );
};

const fromLinear = (channel: number): number => {
  const abs = Math.abs(channel);
  const value =
    abs <= SRGB_GAMMA_EDGE
      ? abs * SRGB_SLOPE
      : (1 + SRGB_OFFSET) * abs ** (1 / SRGB_GAMMA) - SRGB_OFFSET;

  return channel < 0 ? -value : value;
};

const parseNumber = (
  token: string | undefined,
  percentScale: number
): number => {
  if (token === undefined) {
    return Number.NaN;
  }

  if (token === "none") {
    return 0;
  }

  if (hasSuffix(token, "%")) {
    return (leadingNumber(token) / PERCENT) * percentScale;
  }

  return leadingNumber(token);
};

const parseHue = (token: string | undefined): number => {
  if (token === undefined) {
    return Number.NaN;
  }

  if (token === "none") {
    return 0;
  }

  const value = leadingNumber(token);

  if (hasSuffix(token, "turn")) {
    return value * FULL_TURN;
  }

  if (hasSuffix(token, "grad")) {
    return value * GRADIAN;
  }

  if (hasSuffix(token, "rad")) {
    return (value * DEGREES) / Math.PI;
  }

  return value;
};

const parseAlpha = (token: string | undefined): number =>
  token === undefined ? 1 : clamp01(parseNumber(token, 1));

const outside = (gamma: Vec3): boolean =>
  gamma.some((channel) => channel < -GAMUT_SLACK || channel > 1 + GAMUT_SLACK);

const toOklab = (linear: Vec3): Vec3 =>
  multiply(LMS_TO_OKLAB, map3(multiply(LINEAR_SRGB_TO_LMS, linear), Math.cbrt));

const oklabToLinear = (lab: Vec3): Vec3 =>
  multiply(
    LMS_TO_LINEAR_SRGB,
    map3(multiply(OKLAB_TO_LMS, lab), (value) => value ** 3)
  );

const distance = (first: Vec3, second: Vec3): number =>
  Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);

const mapGamut = (linear: Vec3): Vec3 => {
  const [l, a, b] = toOklab(linear);
  const chroma = Math.hypot(a, b);

  if (l >= 1 || l <= 0) {
    return l >= 1 ? [1, 1, 1] : [0, 0, 0];
  }

  const at = (c: number): { lab: Vec3; gamma: Vec3 } => {
    const lab: Vec3 = [l, (a * c) / chroma, (b * c) / chroma];

    return { gamma: map3(oklabToLinear(lab), fromLinear), lab };
  };

  const errorOf = (point: { lab: Vec3; gamma: Vec3 }): number =>
    distance(toOklab(map3(map3(point.gamma, clamp01), toLinear)), point.lab);

  let point = at(chroma);
  let low = 0;
  let high = chroma;
  let inside = true;

  if (errorOf(point) < JND) {
    return map3(point.gamma, clamp01);
  }

  while (high - low > MAP_EPSILON) {
    const mid = (low + high) / 2;
    const next = at(mid);

    if (inside && !outside(next.gamma)) {
      low = mid;
    } else {
      point = next;

      const error = errorOf(next);

      if (error >= JND) {
        high = mid;
      } else if (JND - error < MAP_EPSILON) {
        break;
      } else {
        inside = false;
        low = mid;
      }
    }
  }

  return map3(point.gamma, clamp01);
};

const mixOklab = (from: Rgba, to: Rgba, t: number): Rgba => {
  const a = from.a + (to.a - from.a) * t;

  if (a === 0) {
    return TRANSPARENT;
  }

  const [p0, p1, p2] = toOklab(map3([from.r, from.g, from.b], toLinear));
  const [q0, q1, q2] = toOklab(map3([to.r, to.g, to.b], toLinear));
  const channel = (x: number, y: number): number =>
    (x * from.a + (y * to.a - x * from.a) * t) / a;
  const [r, g, b] = map3(
    map3(
      oklabToLinear([channel(p0, q0), channel(p1, q1), channel(p2, q2)]),
      fromLinear
    ),
    clamp01
  );

  return { a, b, g, r };
};

const TIE = 0.01;

const LOOSE_TIE = 0.05;

const snapped = (values: Vec3, tie: number): Vec3 =>
  values.every(
    (value) =>
      value >= 0 && value <= 1 && Math.abs(((value * BYTE) % 1) - 0.5) > tie
  )
    ? map3(values, (value) => Math.round(value * BYTE) / BYTE)
    : values;

const fromLinearSrgb = (linear: Vec3, alpha: number): ParsedColor => {
  const gamma = map3(linear, fromLinear);
  const clamped = map3(gamma, clamp01);

  if (!outside(gamma)) {
    const [r, g, b] = alpha === 1 ? snapped(clamped, LOOSE_TIE) : clamped;

    return { outOfGamut: false, rgba: { a: alpha, b, g, r } };
  }

  const [r, g, b] = clamped;
  const rgba = { a: alpha, b, g, r };

  const [mr, mg, mb] = mapGamut(linear);

  return {
    mapped: { a: alpha, b: mb, g: mg, r: mr },
    outOfGamut: true,
    rgba,
    wide: { a: alpha, b: gamma[2], g: gamma[1], r: gamma[0] },
  };
};

const fromXyzD65 = (xyz: Vec3, alpha: number): ParsedColor =>
  fromLinearSrgb(multiply(XYZ_TO_LINEAR_SRGB, xyz), alpha);

const fromOklab = (lab: Vec3, alpha: number): ParsedColor =>
  fromLinearSrgb(oklabToLinear(lab), alpha);

const labAxis = (value: number): number =>
  value ** 3 > LAB_EPSILON
    ? value ** 3
    : (LAB_SCALE * value - LAB_OFFSET) / LAB_KAPPA;

const fromLab = ([l, a, b]: Vec3, alpha: number): ParsedColor => {
  const fy = (l + LAB_OFFSET) / LAB_SCALE;
  const fx = fy + a / LAB_A_SCALE;
  const fz = fy - b / LAB_B_SCALE;
  const y = l > LAB_KAPPA * LAB_EPSILON ? fy ** 3 : l / LAB_KAPPA;
  const d50: Vec3 = [
    labAxis(fx) * D50_WHITE[0],
    y * D50_WHITE[1],
    labAxis(fz) * D50_WHITE[2],
  ];

  return fromXyzD65(multiply(D50_TO_D65, d50), alpha);
};

const labSide = (value: number): number =>
  value > LAB_EPSILON
    ? Math.cbrt(value)
    : (LAB_KAPPA * value + LAB_OFFSET) / LAB_SCALE;

const toCssLab = (color: Rgba): Vec3 => {
  const [x, y, z] = multiply(
    LINEAR_SRGB_TO_XYZ_D50,
    map3([color.r, color.g, color.b], toLinear)
  );
  const fx = labSide(x / D50_WHITE[0]);
  const fy = labSide(y);
  const fz = labSide(z / D50_WHITE[2]);

  return [
    LAB_SCALE * fy - LAB_OFFSET,
    LAB_A_SCALE * (fx - fy),
    LAB_B_SCALE * (fy - fz),
  ];
};

const toOklabOf = (color: Rgba): Vec3 =>
  toOklab(map3([color.r, color.g, color.b], toLinear));

const polar = (chroma: number, hue: number): [number, number] => [
  chroma * Math.cos((hue * Math.PI) / DEGREES),
  chroma * Math.sin((hue * Math.PI) / DEGREES),
];

const PREDEFINED: Record<string, (values: Vec3, alpha: number) => ParsedColor> =
  {
    "a98-rgb": (values, alpha) =>
      fromXyzD65(multiply(LINEAR_A98_TO_XYZ, map3(values, a98ToLinear)), alpha),
    "display-p3": (values, alpha) =>
      fromXyzD65(multiply(LINEAR_P3_TO_XYZ, map3(values, toLinear)), alpha),
    "display-p3-linear": (values, alpha) =>
      fromXyzD65(multiply(LINEAR_P3_TO_XYZ, values), alpha),
    "prophoto-rgb": (values, alpha) =>
      fromXyzD65(
        multiply(
          D50_TO_D65,
          multiply(LINEAR_PROPHOTO_TO_XYZ_D50, map3(values, prophotoToLinear))
        ),
        alpha
      ),
    rec2020: (values, alpha) =>
      fromXyzD65(
        multiply(LINEAR_REC2020_TO_XYZ, map3(values, rec2020ToLinear)),
        alpha
      ),
    srgb: (values, alpha) => fromLinearSrgb(map3(values, toLinear), alpha),
    "srgb-linear": (values, alpha) => fromLinearSrgb(values, alpha),
    xyz: (values, alpha) => fromXyzD65(values, alpha),
    "xyz-d50": (values, alpha) =>
      fromXyzD65(multiply(D50_TO_D65, values), alpha),
    "xyz-d65": (values, alpha) => fromXyzD65(values, alpha),
  };

const parsePredefined = (
  channels: string[],
  alpha: number
): ParsedColor | null => {
  const [space = "", x, y, z] = channels;
  const values: Vec3 = [
    parseNumber(x, 1),
    parseNumber(y, 1),
    parseNumber(z, 1),
  ];
  const convert = Object.hasOwn(PREDEFINED, space)
    ? PREDEFINED[space]
    : undefined;

  if (!convert || values.some((value) => Number.isNaN(value))) {
    return null;
  }

  return convert(
    space === "srgb" && alpha === 1 ? snapped(values, TIE) : values,
    alpha
  );
};

const parseRgb = (channels: string[], alpha: number): ParsedColor | null => {
  const [r, g, b] = channels.map((token) =>
    clamp01(parseNumber(token, BYTE) / BYTE)
  );

  if (
    r === undefined ||
    g === undefined ||
    b === undefined ||
    [r, g, b].some((value) => Number.isNaN(value))
  ) {
    return null;
  }

  return { outOfGamut: false, rgba: { a: alpha, b, g, r } };
};

const hslChannel = (hue: number, s: number, l: number, n: number): number => {
  const k = (n + hue / HUE_SIXTH) % HUE_STEPS;

  return (
    l -
    s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, HUE_STEPS - 3 - k, 1))
  );
};

const fromHsl = (hue: number, s: number, l: number): Vec3 => {
  const turned = ((hue % FULL_TURN) + FULL_TURN) % FULL_TURN;

  return [
    hslChannel(turned, s, l, 0),
    hslChannel(turned, s, l, HUE_GREEN),
    hslChannel(turned, s, l, HUE_BLUE),
  ];
};

const fromSrgb = (values: Vec3, alpha: number): ParsedColor => ({
  outOfGamut: false,
  rgba: { a: alpha, b: values[2], g: values[1], r: values[0] },
});

const parsePercent = (token: string | undefined): number =>
  clamp01(parseNumber(token, PERCENT) / PERCENT);

const parseHsl = ([h, s, l]: string[], alpha: number): ParsedColor =>
  fromSrgb(fromHsl(parseHue(h), parsePercent(s), parsePercent(l)), alpha);

const parseHwb = ([h, w, b]: string[], alpha: number): ParsedColor => {
  const white = parsePercent(w);
  const black = parsePercent(b);

  if (white + black >= 1) {
    const gray = white / (white + black);

    return fromSrgb([gray, gray, gray], alpha);
  }

  return fromSrgb(
    map3(
      fromHsl(parseHue(h), 1, HALF),
      (value) => value * (1 - white - black) + white
    ),
    alpha
  );
};

const lightnessOf = (token: string | undefined, full: number): number =>
  Math.min(Math.max(parseNumber(token, full), 0), full);

const chromaOf = (token: string | undefined, full: number): number =>
  Math.max(parseNumber(token, full), 0);

const FUNCTIONS: Record<
  string,
  (
    channels: string[],
    alpha: number,
    explicitAlpha: boolean
  ) => ParsedColor | null
> = {
  color: (channels, alpha, explicitAlpha) =>
    parsePredefined(channels, explicitAlpha ? alpha : 1),
  hsl: parseHsl,
  hsla: parseHsl,
  hwb: parseHwb,
  lab: ([l, a, b], alpha) =>
    fromLab(
      [
        lightnessOf(l, LAB_LIGHTNESS),
        parseNumber(a, LAB_AXIS),
        parseNumber(b, LAB_AXIS),
      ],
      alpha
    ),
  lch: ([l, c, h], alpha) =>
    fromLab(
      [
        lightnessOf(l, LAB_LIGHTNESS),
        ...polar(chromaOf(c, LCH_CHROMA), parseHue(h)),
      ],
      alpha
    ),
  oklab: ([l, a, b], alpha) =>
    fromOklab(
      [lightnessOf(l, 1), parseNumber(a, OK_CHROMA), parseNumber(b, OK_CHROMA)],
      alpha
    ),
  oklch: ([l, c, h], alpha) =>
    fromOklab(
      [lightnessOf(l, 1), ...polar(chromaOf(c, OK_CHROMA), parseHue(h))],
      alpha
    ),
  rgb: parseRgb,
  rgba: parseRgb,
};

const PARSED_CAP = 1024;

const RATIO_DIGITS = 2;
const RATIO_CENTS = 10 ** RATIO_DIGITS;
const RATIO_SLACK = 1e-9;

const parsedColors = new Map<string, ParsedColor | null>();

const parseFresh = (input: string): ParsedColor | null => {
  const value = input.trim().toLowerCase();

  if (value === "transparent") {
    return { outOfGamut: false, rgba: TRANSPARENT };
  }

  const groups = COLOR_FUNCTION.exec(value)?.groups;
  const name = groups?.fn ?? "";
  const parse = Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : undefined;

  if (!parse) {
    return null;
  }

  const [main = "", alphaToken] = (groups?.inner ?? "")
    .replace(COMMA, " ")
    .split("/");
  const channels = main.trim().split(WHITESPACE);
  const alpha = parseAlpha(alphaToken?.trim() ?? channels[3]);

  const parsed = parse(channels, alpha, alphaToken !== undefined);
  const { a, b, g, r } = parsed?.rgba ?? TRANSPARENT;

  return [a, b, g, r].every(Number.isFinite) ? parsed : null;
};

const parseColor = (input: string): ParsedColor | null => {
  const known = parsedColors.get(input);

  if (known !== undefined) {
    return known;
  }

  if (parsedColors.size >= PARSED_CAP) {
    parsedColors.clear();
  }

  const parsed = parseFresh(input);

  parsedColors.set(input, parsed);

  return parsed;
};

const premultiply = (color: Rgba): Rgba => ({
  a: color.a,
  b: color.b * color.a,
  g: color.g * color.a,
  r: color.r * color.a,
});

const over = (top: Rgba, bottom: Rgba): Rgba => ({
  a: top.a + bottom.a * (1 - top.a),
  b: top.b + bottom.b * (1 - top.a),
  g: top.g + bottom.g * (1 - top.a),
  r: top.r + bottom.r * (1 - top.a),
});

const unpremultiply = (color: Rgba): Rgba =>
  color.a === 0
    ? TRANSPARENT
    : {
        a: color.a,
        b: color.b / color.a,
        g: color.g / color.a,
        r: color.r / color.a,
      };

const luminance = (color: Rgba): number =>
  LUMINANCE[0] * toLinear(color.r) +
  LUMINANCE[1] * toLinear(color.g) +
  LUMINANCE[2] * toLinear(color.b);

const contrastRatio = (a: Rgba, b: Rgba): number => {
  const first = luminance(a);
  const second = luminance(b);

  return (
    (Math.max(first, second) + CONTRAST_FLARE) /
    (Math.min(first, second) + CONTRAST_FLARE)
  );
};

const DESCENT_STEPS = 24;

const DESCENT_GAP = 1e-6;

const LINE_STEPS = 32;

const luminanceOf = (point: Vec3): number =>
  LUMINANCE[0] * toLinear(point[0]) +
  LUMINANCE[1] * toLinear(point[1]) +
  LUMINANCE[2] * toLinear(point[2]);

const slopeOf = (channel: number): number =>
  channel <= SRGB_LINEAR_EDGE
    ? 1 / SRGB_SLOPE
    : (SRGB_GAMMA / (1 + SRGB_OFFSET)) *
      ((channel + SRGB_OFFSET) / (1 + SRGB_OFFSET)) ** (SRGB_GAMMA - 1);

const lineMin = (from: Vec3, to: Vec3): Vec3 => {
  const at = (t: number): Vec3 => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
  let low = 0;
  let high = 1;

  for (let step = 0; step < LINE_STEPS; step += 1) {
    const left = low + (high - low) / 3;
    const right = high - (high - low) / 3;

    if (luminanceOf(at(left)) <= luminanceOf(at(right))) {
      high = right;
    } else {
      low = left;
    }
  }

  return at((low + high) / 2);
};

const leastBy = (
  points: readonly Vec3[],
  score: (point: Vec3) => number
): Vec3 => {
  let least: Vec3 = [0, 0, 0];
  let low = Infinity;

  for (const point of points) {
    const value = score(point);

    if (value < low) {
      least = point;
      low = value;
    }
  }

  return least;
};

const darkest = (colors: readonly Rgba[]): number => {
  const points = colors.map((color): Vec3 => [color.r, color.g, color.b]);
  let [r, g, b] = [Infinity, Infinity, Infinity];

  for (const point of points) {
    r = Math.min(r, point[0]);
    g = Math.min(g, point[1]);
    b = Math.min(b, point[2]);
  }

  let bound = luminanceOf([r, g, b]);
  let x = leastBy(points, luminanceOf);

  for (let step = 0; step < DESCENT_STEPS; step += 1) {
    const slope: Vec3 = [
      LUMINANCE[0] * slopeOf(x[0]),
      LUMINANCE[1] * slopeOf(x[1]),
      LUMINANCE[2] * slopeOf(x[2]),
    ];
    const far = leastBy(points, (point) => dot(slope, point));
    const gap = dot(slope, x) - dot(slope, far);

    bound = Math.max(bound, luminanceOf(x) - gap);

    if (gap <= DESCENT_GAP) {
      return bound;
    }

    x = lineMin(x, far);
  }

  return bound;
};

const lightest = (colors: readonly Rgba[]): number => {
  let high = -Infinity;

  for (const color of colors) {
    high = Math.max(high, luminance(color));
  }

  return high;
};

const holdsAll = (
  texts: readonly Rgba[],
  backs: readonly Rgba[],
  need: number
): boolean | null => {
  if (texts.length === 0 || backs.length === 0) {
    return null;
  }

  const inkLow = Math.max(0, darkest(texts)) + CONTRAST_FLARE;
  const inkHigh = lightest(texts) + CONTRAST_FLARE;
  const paperLow = Math.max(0, darkest(backs)) + CONTRAST_FLARE;
  const paperHigh = lightest(backs) + CONTRAST_FLARE;

  if (paperLow / inkHigh >= need || inkLow / paperHigh >= need) {
    return true;
  }

  return Math.max(paperHigh / inkLow, inkHigh / paperLow) < need ? false : null;
};

const toOklch = (color: Rgba): Oklch => {
  const [l, a, b] = toOklab([
    toLinear(color.r),
    toLinear(color.g),
    toLinear(color.b),
  ]);
  const hue = (Math.atan2(b, a) * DEGREES) / Math.PI;

  return { c: Math.hypot(a, b), h: hue < 0 ? hue + FULL_TURN : hue, l };
};

const fromOklch = (
  lightness: number,
  chroma: number,
  hue: number
): ParsedColor => fromOklab([lightness, ...polar(chroma, hue)], 1);

const toHex = (color: Rgba): string =>
  `#${[color.r, color.g, color.b]
    .map((channel) =>
      Math.round(clamp01(channel) * BYTE)
        .toString(HEX)
        .padStart(2, "0")
    )
    .join("")}`;

const toCss = (color: Rgba): string =>
  `rgb(${Math.round(color.r * BYTE)} ${Math.round(color.g * BYTE)} ${Math.round(color.b * BYTE)})`;

const LINEAR_SRGB_TO_P3: Matrix = [
  [0.8224619687143623, 0.17753803128563775, 0],
  [0.0331941988504504, 0.9668058011495496, 0],
  [0.0170826308236444, 0.0723974406543069, 0.9105199285220487],
];

const P3_DIGITS = 4;

const toP3 = (color: Rgba): string => {
  const p3 = map3(
    multiply(LINEAR_SRGB_TO_P3, [
      toLinear(color.r),
      toLinear(color.g),
      toLinear(color.b),
    ]),
    fromLinear
  );

  return `color(display-p3 ${p3.map((channel) => Number(clamp01(channel).toFixed(P3_DIGITS))).join(" ")})`;
};

const LINEAR_SRGB_TO_XYZ: Matrix = [
  [0.4123907992659595, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151036, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559185, 0.11919477979462598, 0.9505321522496606],
];

const D65_WHITE: Vec3 = [0.3127 / 0.329, 1, (1 - 0.3127 - 0.329) / 0.329];

const LAB_TWENTY_FIVE_POW_7 = 25 ** 7;

const toLab = (color: Rgba): Vec3 => {
  const [x, y, z] = multiply(
    LINEAR_SRGB_TO_XYZ,
    map3([color.r, color.g, color.b], toLinear)
  );
  const fx = labSide(x / D65_WHITE[0]);
  const fy = labSide(y / D65_WHITE[1]);
  const fz = labSide(z / D65_WHITE[2]);

  return [
    LAB_SCALE * fy - LAB_OFFSET,
    LAB_A_SCALE * (fx - fy),
    LAB_B_SCALE * (fy - fz),
  ];
};

const radians = (degrees: number): number => (degrees * Math.PI) / DEGREES;

const hueOf = (b: number, a: number): number => {
  if (a === 0 && b === 0) {
    return 0;
  }

  const hue = (Math.atan2(b, a) * DEGREES) / Math.PI;

  return hue < 0 ? hue + FULL_TURN : hue;
};

const deltaE2000 = (first: Rgba, second: Rgba): number => {
  const [l1, a1, b1] = toLab(first);
  const [l2, a2, b2] = toLab(second);
  const meanC = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g =
    0.5 * (1 - Math.sqrt(meanC ** 7 / (meanC ** 7 + LAB_TWENTY_FIVE_POW_7)));
  const p1 = a1 * (1 + g);
  const p2 = a2 * (1 + g);
  const c1 = Math.hypot(p1, b1);
  const c2 = Math.hypot(p2, b2);
  const h1 = hueOf(b1, p1);
  const h2 = hueOf(b2, p2);
  const dl = l2 - l1;
  const dc = c2 - c1;
  let dh = 0;

  if (c1 * c2 !== 0) {
    dh = h2 - h1;

    if (dh > DEGREES) {
      dh -= FULL_TURN;
    } else if (dh < -DEGREES) {
      dh += FULL_TURN;
    }
  }

  const bigDh = 2 * Math.sqrt(c1 * c2) * Math.sin(radians(dh / 2));
  const meanL = (l1 + l2) / 2;
  const meanCp = (c1 + c2) / 2;
  let meanH = h1 + h2;

  if (c1 * c2 !== 0) {
    const wrap = h1 + h2 < FULL_TURN ? FULL_TURN : -FULL_TURN;

    meanH = Math.abs(h1 - h2) <= DEGREES ? (h1 + h2) / 2 : (h1 + h2 + wrap) / 2;
  }

  const t =
    1 -
    0.17 * Math.cos(radians(meanH - 30)) +
    0.24 * Math.cos(radians(2 * meanH)) +
    0.32 * Math.cos(radians(3 * meanH + 6)) -
    0.2 * Math.cos(radians(4 * meanH - 63));
  const theta = 30 * Math.exp(-(((meanH - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(meanCp ** 7 / (meanCp ** 7 + LAB_TWENTY_FIVE_POW_7));
  const sl =
    1 + (0.015 * (meanL - 50) ** 2) / Math.sqrt(20 + (meanL - 50) ** 2);
  const sc = 1 + 0.045 * meanCp;
  const sh = 1 + 0.015 * meanCp * t;
  const rt = -Math.sin(radians(2 * theta)) * rc;

  return Math.sqrt(
    (dl / sl) ** 2 +
      (dc / sc) ** 2 +
      (bigDh / sh) ** 2 +
      rt * (dc / sc) * (bigDh / sh)
  );
};

const blend = (top: Rgba, bottom: Rgba): Rgba =>
  unpremultiply(over(premultiply(top), premultiply(bottom)));

const rgbaOf = (value: string): Rgba | null => parseColor(value)?.rgba ?? null;

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const piled = (coat: readonly (readonly Rgba[])[]): Rgba[] => {
  const peaks = coat.map((tones) =>
    Math.max(0, ...tones.map((tone) => tone.a))
  );

  return coat.flatMap((tones, index) => {
    let rest = 0;

    for (const [at, peak] of indexed(peaks)) {
      rest += at === index ? 0 : peak * (1 - rest);
    }

    return tones.map((tone) => ({
      ...tone,
      a: tone.a > 0 ? tone.a + rest * (1 - tone.a) : 0,
    }));
  });
};

const tonesIn = (color: ParsedColor): Rgba[] =>
  color.wide && color.mapped
    ? [color.rgba, color.mapped, color.wide]
    : [color.rgba];

const endsOf = (tone: Rgba): Rgba[] => {
  const levels = new Set(
    [tone.r, tone.g, tone.b].map((channel) => Math.round(channel * BYTE))
  );

  return levels.size === 1 && (levels.has(0) || levels.has(BYTE))
    ? [tone]
    : [
        { a: tone.a, b: 0, g: 0, r: 0 },
        { a: tone.a, b: 1, g: 1, r: 1 },
      ];
};

const ratioDigits = (ratio: number): string =>
  (Math.floor(ratio * RATIO_CENTS + RATIO_SLACK) / RATIO_CENTS).toFixed(
    RATIO_DIGITS
  );

const ratioText = (ratio: number): string => `${ratioDigits(ratio)}:1`;

export type { ParsedColor, Rgba };
export {
  COLOR_TOKEN,
  PERCENT,
  TRANSPARENT,
  WHITE,
  blend,
  contrastRatio,
  deltaE2000,
  endsOf,
  fromOklch,
  hexOf,
  holdsAll,
  luminance,
  mixOklab,
  over,
  parseColor,
  premultiply,
  ratioDigits,
  ratioText,
  rgbaOf,
  toCss,
  toHex,
  piled,
  tonesIn,
  toCssLab,
  fromLinear,
  oklabToLinear,
  toLinear,
  toOklabOf,
  toOklch,
  toP3,
  unpremultiply,
};
