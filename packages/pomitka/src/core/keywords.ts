const SIDES = ["top", "right", "bottom", "left"] as const;

const BORDER_SIDES = ["Top", "Right", "Bottom", "Left"] as const;

const PSEUDOS = ["::before", "::after"] as const;

const FIELD_TAGS: ReadonlySet<string> = new Set([
  "input",
  "select",
  "textarea",
]);

const PRESENTATIONAL: ReadonlySet<string> = new Set(["none", "presentation"]);

const TRANSPARENT_ROLES: ReadonlySet<string> = new Set([
  "",
  "generic",
  "none",
  "presentation",
]);

const TABLE_ROLES: ReadonlySet<string> = new Set(["table", "grid", "treegrid"]);

const SCROLLING: ReadonlySet<string> = new Set(["auto", "scroll"]);

const PINNED: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const CLIPS: ReadonlySet<string> = new Set(["hidden", "clip"]);

const OUT_OF_FLOW: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const WEB_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

const URL_ONLY: Readonly<RegExp> = /^url\("(?<url>[^"]+)"\)$/u;

const HUMAN_TEXT: Readonly<RegExp> = /[\p{L}\p{N}]/u;

const VOWEL: Readonly<RegExp> = /^[aeiou]/u;

const BOXES: ReadonlySet<string> = new Set([
  "border-box",
  "padding-box",
  "content-box",
]);

const TILING: Readonly<Record<string, readonly [string, string]>> = {
  "repeat-x": ["repeat", "no-repeat"],
  "repeat-y": ["no-repeat", "repeat"],
};

const LAYOUTS: ReadonlySet<string> = new Set([
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
]);

const CLIPPING: ReadonlySet<string> = new Set([
  "auto",
  "scroll",
  "hidden",
  "clip",
]);

const GRADIENTS: ReadonlySet<string> = new Set([
  "linearGradient",
  "radialGradient",
]);

const ANGLE: Readonly<RegExp> =
  /^(?<value>-?[\d.]+)(?<unit>deg|grad|rad|turn)$/u;

const WIDE_COLOR: Readonly<RegExp> =
  /^color\((?<space>[\w-]+) (?<channels>[^)]+)\)$/u;

export {
  ANGLE,
  BOXES,
  CLIPPING,
  GRADIENTS,
  LAYOUTS,
  TILING,
  WIDE_COLOR,
  BORDER_SIDES,
  CLIPS,
  FIELD_TAGS,
  HUMAN_TEXT,
  OUT_OF_FLOW,
  PINNED,
  PRESENTATIONAL,
  PSEUDOS,
  REDUCE_QUERY,
  SCROLLING,
  SIDES,
  TABLE_ROLES,
  TRANSPARENT_ROLES,
  URL_ONLY,
  VOWEL,
  WEB_PROTOCOLS,
};
