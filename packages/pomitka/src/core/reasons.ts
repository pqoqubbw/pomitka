const ROUNDING_REASON = "the ratio is within rounding of the threshold";

const SPOT_REASON =
  "its contrast is too low in one part of the text and high enough in the rest";

const WIDE_REASON = "a wide-gamut color is clipped to srgb before measuring";

const SCHEME_REASON = "the page background depends on the color scheme";

const OVERLAP_REASON = "another element overlaps it";

const COVERED_REASON =
  "measured on its own background, but another element might cover it";

const COVERED_LINE = "Another element might cover it";

const MEDIA_REASON = "the text sits over an image or video";

const VEIL_REASON =
  "this layer covers the page, so text behind it is checked after it closes";

const CROSSED_REASON =
  "another open dialog or popover shares this spot, and the one opened last paints on top";

const FALLBACK_REASON =
  "the role attribute lists fallback roles, and browsers differ in which one they use";

const UNSURE_REASON = "the name may come from shadow dom or generated content";

const HIDDEN_WORDS_REASON =
  "its text is hidden with visibility for now, and a script may show it later";

const PARKED_REASON =
  "its only text is a css tooltip that stays hidden until hover or focus";

const UNLOADED_REASON =
  "its name is the alt of a hidden image that has not loaded yet";

const UNLOADED_LINE = "Named by an image that hasn't loaded";

const HIDDEN_WORDS_LINE = "Its text is hidden for now";

const GLYPH_REASON = "its name is only a character of an icon font, not a word";

const GLYPH_LINE = "An icon font character isn't a word";

const CHANGED_REASON = "the page changed while it was measured";

const GLYPHS: Readonly<RegExp> = /^[\p{Co}\s]+$/u;

export {
  CHANGED_REASON,
  COVERED_LINE,
  COVERED_REASON,
  CROSSED_REASON,
  FALLBACK_REASON,
  GLYPH_LINE,
  GLYPH_REASON,
  GLYPHS,
  HIDDEN_WORDS_LINE,
  HIDDEN_WORDS_REASON,
  PARKED_REASON,
  MEDIA_REASON,
  OVERLAP_REASON,
  ROUNDING_REASON,
  SPOT_REASON,
  SCHEME_REASON,
  UNLOADED_LINE,
  UNLOADED_REASON,
  UNSURE_REASON,
  VEIL_REASON,
  WIDE_REASON,
};
