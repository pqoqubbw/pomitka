type Role =
  | "--color-bg"
  | "--color-bg-subtle"
  | "--color-border"
  | "--color-border-control"
  | "--color-border-strong"
  | "--color-brand"
  | "--color-control"
  | "--color-control-hover"
  | "--color-counter-outline"
  | "--color-dark-border-strong"
  | "--color-dark-fg-body"
  | "--color-fg"
  | "--color-fg-body"
  | "--color-fg-inverse"
  | "--color-fg-muted"
  | "--color-fg-subtle"
  | "--color-fix"
  | "--color-fix-fg"
  | "--color-fix-text"
  | "--color-focus"
  | "--color-group-aria"
  | "--color-group-aria-fg"
  | "--color-group-contrast"
  | "--color-group-contrast-fg"
  | "--color-group-focus"
  | "--color-group-focus-fg"
  | "--color-group-input"
  | "--color-group-input-fg"
  | "--color-group-layout"
  | "--color-group-layout-fg"
  | "--color-group-links"
  | "--color-group-links-fg"
  | "--color-group-media"
  | "--color-group-media-fg"
  | "--color-group-modes"
  | "--color-group-modes-fg"
  | "--color-group-motion"
  | "--color-group-motion-fg"
  | "--color-group-names"
  | "--color-group-names-fg"
  | "--color-group-page"
  | "--color-group-page-fg"
  | "--color-group-pointer"
  | "--color-group-pointer-fg"
  | "--color-group-structure"
  | "--color-group-structure-fg"
  | "--color-group-targets"
  | "--color-group-targets-fg"
  | "--color-group-touch"
  | "--color-group-touch-fg"
  | "--color-highlight"
  | "--color-hover"
  | "--color-improve"
  | "--color-improve-fg"
  | "--color-mock-fill"
  | "--color-mock-fill-strong"
  | "--color-panel"
  | "--color-pass-text"
  | "--color-review"
  | "--color-review-fg"
  | "--color-ring"
  | "--color-ring-faint"
  | "--color-selected"
  | "--color-shadow"
  | "--color-shadow-drag"
  | "--color-shadow-faint"
  | "--color-shadow-lift"
  | "--color-shadow-mid"
  | "--color-shadow-near"
  | "--color-shadow-soft"
  | "--color-shadow-strong"
  | "--color-tile-outline";

const COLORS: readonly (readonly [Role, string, string, string, string])[] = [
  ["--color-bg", "#ffffff", "", "#0a0a0a", ""],
  ["--color-bg-subtle", "#f4f4f4", "", "#1f1f1f", ""],
  ["--color-border", "#e5e5e5", "", "#2e2e2e", ""],
  ["--color-border-control", "#767676", "", "#8f8f8f", ""],
  ["--color-border-strong", "#d4d4d4", "", "#404040", ""],
  ["--color-brand", "#000000", "", "#ffffff", ""],
  ["--color-control", "rgb(0 0 0/3%)", "", "#1f1f1f", ""],
  ["--color-control-hover", "rgb(0 0 0/6%)", "", "#2e2e2e", ""],
  ["--color-counter-outline", "rgb(0 0 0/24%)", "", "rgb(0 0 0/24%)", ""],
  ["--color-dark-border-strong", "#404040", "", "#d4d4d4", ""],
  ["--color-dark-fg-body", "#d4d4d4", "", "#404040", ""],
  ["--color-fg", "#171717", "", "#efefef", ""],
  ["--color-fg-body", "#404040", "", "#d4d4d4", ""],
  ["--color-fg-inverse", "#ffffff", "", "#171717", ""],
  ["--color-fg-muted", "#666666", "", "#a3a3a3", ""],
  ["--color-fg-subtle", "#767676", "", "#8f8f8f", ""],
  ["--color-fix", "#c60000", "0.716 0 0.048", "#c60000", "0.716 0 0.048"],
  ["--color-fix-fg", "#ffffff", "", "#ffffff", ""],
  ["--color-fix-text", "#b70000", "0.659 0 0.04", "#ff9c9d", "1 0.623 0.619"],
  ["--color-focus", "#171717", "", "#efefef", ""],
  [
    "--color-group-aria",
    "#3cebff",
    "0.468 0.91 0.991",
    "#00506d",
    "0.063 0.307 0.418",
  ],
  [
    "--color-group-aria-fg",
    "#00506d",
    "0.063 0.307 0.418",
    "#3cebff",
    "0.468 0.91 0.991",
  ],
  ["--color-group-contrast", "#f6a5ff", "0.92 0.66 1", "#75037c", ""],
  ["--color-group-contrast-fg", "#75037c", "", "#f6a5ff", "0.92 0.66 1"],
  ["--color-group-focus", "#8cc5ff", "0.598 0.767 1", "#1c398e", ""],
  ["--color-group-focus-fg", "#1c398e", "", "#8cc5ff", "0.598 0.767 1"],
  [
    "--color-group-input",
    "#ff9ada",
    "0.994 0.62 0.846",
    "#8c0042",
    "0.501 0.064 0.256",
  ],
  [
    "--color-group-input-fg",
    "#8c0042",
    "0.501 0.064 0.256",
    "#ff9ada",
    "0.994 0.62 0.846",
  ],
  [
    "--color-group-layout",
    "#6ed5ff",
    "0.534 0.824 1",
    "#004a7d",
    "0.007 0.284 0.476",
  ],
  [
    "--color-group-layout-fg",
    "#004a7d",
    "0.007 0.284 0.476",
    "#6ed5ff",
    "0.534 0.824 1",
  ],
  ["--color-group-links", "#a2b3ff", "0.648 0.699 1", "#312c86", ""],
  ["--color-group-links-fg", "#312c86", "", "#a2b3ff", "0.648 0.699 1"],
  [
    "--color-group-media",
    "#ffd000",
    "1 0.823 0.108",
    "#802e00",
    "0.464 0.2 0.023",
  ],
  [
    "--color-group-media-fg",
    "#802e00",
    "0.464 0.2 0.023",
    "#ffd000",
    "1 0.823 0.108",
  ],
  ["--color-group-modes", "#dab1ff", "0.83 0.702 1", "#5b108e", ""],
  ["--color-group-modes-fg", "#5b108e", "", "#dab1ff", "0.83 0.702 1"],
  ["--color-group-motion", "#5bf69d", "", "#00581e", "0.05 0.34 0.145"],
  ["--color-group-motion-fg", "#00581e", "0.05 0.34 0.145", "#5bf69d", ""],
  [
    "--color-group-names",
    "#ffdf00",
    "1 0.878 0.116",
    "#783a00",
    "0.438 0.242 0.039",
  ],
  [
    "--color-group-names-fg",
    "#783a00",
    "0.438 0.242 0.039",
    "#ffdf00",
    "1 0.878 0.116",
  ],
  ["--color-group-page", "#c5b3ff", "0.759 0.704 1", "#4e129d", ""],
  ["--color-group-page-fg", "#4e129d", "", "#c5b3ff", "0.759 0.704 1"],
  [
    "--color-group-pointer",
    "#00f3d6",
    "0.273 0.946 0.843",
    "#00524d",
    "0.041 0.314 0.299",
  ],
  [
    "--color-group-pointer-fg",
    "#00524d",
    "0.041 0.314 0.299",
    "#00f3d6",
    "0.273 0.946 0.843",
  ],
  [
    "--color-group-structure",
    "#00f3ab",
    "0.367 0.937 0.692",
    "#005238",
    "0 0.316 0.226",
  ],
  [
    "--color-group-structure-fg",
    "#005238",
    "0 0.316 0.226",
    "#00f3ab",
    "0.367 0.937 0.692",
  ],
  ["--color-group-targets", "#b5f60b", "", "#315500", "0.224 0.329 0.052"],
  ["--color-group-targets-fg", "#315500", "0.224 0.329 0.052", "#b5f60b", ""],
  [
    "--color-group-touch",
    "#ffb450",
    "1 0.72 0.386",
    "#842200",
    "0.476 0.166 0.044",
  ],
  [
    "--color-group-touch-fg",
    "#842200",
    "0.476 0.166 0.044",
    "#ffb450",
    "1 0.72 0.386",
  ],
  ["--color-highlight", "rgb(255 255 255/80%)", "", "rgb(255 255 255/10%)", ""],
  ["--color-hover", "#f4f4f4", "", "#262626", ""],
  [
    "--color-improve",
    "#00847d",
    "0.082 0.514 0.491",
    "#00847d",
    "0.082 0.514 0.491",
  ],
  ["--color-improve-fg", "#ffffff", "", "#ffffff", ""],
  ["--color-mock-fill", "rgb(0 0 0/2%)", "", "rgb(0 0 0/2%)", ""],
  ["--color-mock-fill-strong", "rgb(0 0 0/4%)", "", "rgb(0 0 0/4%)", ""],
  ["--color-panel", "#ffffff", "", "#171717", ""],
  ["--color-pass-text", "#007924", "0 0.475 0.154", "#5bf69d", ""],
  ["--color-review", "#bd4a00", "0.688 0.32 0", "#bd4a00", "0.688 0.32 0"],
  ["--color-review-fg", "#ffffff", "", "#ffffff", ""],
  ["--color-ring", "rgb(0 0 0/16%)", "", "rgb(0 0 0/60%)", ""],
  ["--color-ring-faint", "rgb(0 0 0/6%)", "", "rgb(0 0 0/6%)", ""],
  ["--color-selected", "#efefef", "", "#2e2e2e", ""],
  ["--color-shadow", "rgb(0 0 0/5%)", "", "rgb(0 0 0/20%)", ""],
  ["--color-shadow-drag", "rgb(0 0 0/16%)", "", "rgb(0 0 0/16%)", ""],
  ["--color-shadow-faint", "rgb(0 0 0/4%)", "", "rgb(0 0 0/4%)", ""],
  ["--color-shadow-lift", "rgb(0 0 0/10%)", "", "rgb(0 0 0/10%)", ""],
  ["--color-shadow-mid", "rgb(0 0 0/8%)", "", "rgb(0 0 0/8%)", ""],
  ["--color-shadow-near", "rgb(0 0 0/12%)", "", "rgb(0 0 0/12%)", ""],
  ["--color-shadow-soft", "rgb(0 0 0/2%)", "", "rgb(0 0 0/16%)", ""],
  ["--color-shadow-strong", "rgb(0 0 0/24%)", "", "rgb(0 0 0/24%)", ""],
  ["--color-tile-outline", "rgb(0 0 0/16%)", "", "rgb(0 0 0/16%)", ""],
];

const TYPE_CSS =
  "--font-weight-book:450;--font-weight-medium:500;--font-weight-semibold:600;--leading-13:20px;--leading-15:22px;--leading-line-16:16px;--leading-line-20:20px;--text-11:11px;--text-12:12px;--text-13:13px;--text-15:15px;--tracking-0:0em;--tracking-13:-0.0025em;--tracking-15:-0.009em;";

export type { Role };
export { COLORS, TYPE_CSS };
