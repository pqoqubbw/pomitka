import { EDGE } from "../dock";
import { BADGE_STACK } from "../metrics";
import { anchorCss } from "./corner";

const PANEL_MAX = `calc(100vh - ${BADGE_STACK + EDGE}px)`;

const shellCss = (): string => `
.ui{--hairline:0.5px;--dp:0.015625px;position:fixed;inset:0;pointer-events:none;color:var(--color-fg);font-family:var(--font-sans);font-size:var(--text-13);line-height:var(--leading-line-20);font-weight:var(--font-weight-medium);letter-spacing:var(--tracking-13);font-feature-settings:"calt" 1;font-synthesis:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
.ui *,.ui *::before,.ui *::after{box-sizing:border-box;margin:0;padding:0}
.ui button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;text-align:inherit;cursor:default;-webkit-tap-highlight-color:transparent}
.ui a{color:inherit;text-decoration:none;cursor:default}
.ui :focus{outline:none}
.ui :focus-visible{outline:2px solid var(--color-focus);outline-offset:2px}
.ui [hidden]{display:none!important}
.ui.sh-still *,.ui.sh-still *::before,.ui.sh-still *::after{transition:none!important}
.sh-anchor{position:fixed;max-height:${PANEL_MAX}}
${anchorCss(".sh-anchor")}
.sh-card>*{position:fixed;transform-origin:top left}
.ui.sh-docked{position:absolute;inset:auto;left:0;top:0;width:max-content;height:auto;z-index:1}
.ui.sh-docked .sh-card>*{position:relative}
.ui.sh-docked[data-above="true"] .sh-card>*{translate:0 -100%;transform-origin:bottom left}
.ui .sh-swap-copy{position:absolute;left:0;top:0;margin:0;translate:none;max-height:none;pointer-events:none}
.ui .sh-swap-veil{position:absolute;left:0;right:0;bottom:0;background:inherit;pointer-events:none}
.sh-exits{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
.sh-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (forced-colors:active){.ui :focus-visible{outline-color:Highlight}}
`;

export { shellCss };
