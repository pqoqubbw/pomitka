const ROUNDING_REASON = "the ratio is within rounding of the threshold";

const WIDE_REASON = "a wide-gamut color is clipped to srgb before measuring";

const OFFSCREEN_REASON = "offscreen, confirmed when scrolled into view";

const OFFSCREEN_LINE = "Checked again once scrolled into view";

const SCHEME_REASON = "the page background depends on the color scheme";

const OVERLAP_REASON = "another element overlaps it";

const FALLBACK_REASON =
  "the role attribute lists fallback roles, and browsers differ in which one they use";

const UNSURE_REASON = "the name may come from shadow dom or generated content";

export {
  FALLBACK_REASON,
  OFFSCREEN_LINE,
  OFFSCREEN_REASON,
  OVERLAP_REASON,
  ROUNDING_REASON,
  SCHEME_REASON,
  UNSURE_REASON,
  WIDE_REASON,
};
