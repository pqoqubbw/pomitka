const ROUNDING_REASON = "the ratio is within rounding of the threshold";

const WIDE_REASON = "a wide-gamut color is clipped to srgb before measuring";

const OFFSCREEN_REASON = "offscreen, confirmed when scrolled into view";

const SCHEME_REASON = "the page background depends on the color scheme";

const OVERLAP_REASON = "another element overlaps it";

export {
  OFFSCREEN_REASON,
  OVERLAP_REASON,
  ROUNDING_REASON,
  SCHEME_REASON,
  WIDE_REASON,
};
