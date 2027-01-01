import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { altText } from "../src/rules/alt-text";
import { anchorUnderHeader } from "../src/rules/anchor-under-header";
import { ariaActivedescendant } from "../src/rules/aria-activedescendant";
import { ariaAllowed } from "../src/rules/aria-allowed";
import { ariaAttr } from "../src/rules/aria-attr";
import { ariaChildren } from "../src/rules/aria-children";
import { ariaConflict } from "../src/rules/aria-conflict";
import { ariaKeyshortcuts } from "../src/rules/aria-keyshortcuts";
import { ariaOwns } from "../src/rules/aria-owns";
import { ariaProhibited } from "../src/rules/aria-prohibited";
import { ariaRange } from "../src/rules/aria-range";
import { ariaRef } from "../src/rules/aria-ref";
import { ariaRequired } from "../src/rules/aria-required";
import { ariaStateSync } from "../src/rules/aria-state-sync";
import { ariaValue } from "../src/rules/aria-value";
import { autoAdvance } from "../src/rules/auto-advance";
import { autocomplete } from "../src/rules/autocomplete";
import { autocompleteMissing } from "../src/rules/autocomplete-missing";
import { autoplayAudio } from "../src/rules/autoplay-audio";
import { autoplayLoop } from "../src/rules/autoplay-loop";
import { bodyHidden } from "../src/rules/body-hidden";
import { buttonType } from "../src/rules/button-type";
import { bypass } from "../src/rules/bypass";
import { characterShortcuts } from "../src/rules/character-shortcuts";
import { clippedText } from "../src/rules/clipped-text";
import { cmdClick } from "../src/rules/cmd-click";
import { colorScheme } from "../src/rules/color-scheme";
import { compositeKeys } from "../src/rules/composite-keys";
import { consistentHelp } from "../src/rules/consistent-help";
import { consistentNavigation } from "../src/rules/consistent-navigation";
import { containerName } from "../src/rules/container-name";
import { contextChange } from "../src/rules/context-change";
import { contrast } from "../src/rules/contrast";
import { coveredControl } from "../src/rules/covered-control";
import { cursorDisabled } from "../src/rules/cursor-disabled";
import { cursorLink } from "../src/rules/cursor-link";
import { deadEllipsis } from "../src/rules/dead-ellipsis";
import { deprecatedAria } from "../src/rules/deprecated-aria";
import { dialogFocus } from "../src/rules/dialog-focus";
import { dialogScroll } from "../src/rules/dialog-scroll";
import { dl } from "../src/rules/dl";
import { dragging } from "../src/rules/dragging";
import { dupId } from "../src/rules/dup-id";
import { emptyCaption } from "../src/rules/empty-caption";
import { emptyHeading } from "../src/rules/empty-heading";
import { emptyRoledescription } from "../src/rules/empty-roledescription";
import { emptyTh } from "../src/rules/empty-th";
import { errorIdentification } from "../src/rules/error-identification";
import { escapeClose } from "../src/rules/escape-close";
import { fakeLink } from "../src/rules/fake-link";
import { fieldBoundary } from "../src/rules/field-boundary";
import { flashes } from "../src/rules/flashes";
import { focusAppearance } from "../src/rules/focus-appearance";
import { focusEscape } from "../src/rules/focus-escape";
import { focusInvisible } from "../src/rules/focus-invisible";
import { focusLost } from "../src/rules/focus-lost";
import { focusNavigation } from "../src/rules/focus-navigation";
import { focusObscured } from "../src/rules/focus-obscured";
import { focusVisible } from "../src/rules/focus-visible";
import { forcedFocus } from "../src/rules/forced-focus";
import { forcedIcon } from "../src/rules/forced-icon";
import { formGroup } from "../src/rules/form-group";
import { frameNames } from "../src/rules/frame-names";
import { genericTitle } from "../src/rules/generic-title";
import { headerData } from "../src/rules/header-data";
import { headingOrder } from "../src/rules/heading-order";
import { hiddenFocus } from "../src/rules/hidden-focus";
import { hoverContent } from "../src/rules/hover-content";
import { hoverShift } from "../src/rules/hover-shift";
import { iframeTabindex } from "../src/rules/iframe-tabindex";
import { imageAlt } from "../src/rules/image-alt";
import { imgNoSize } from "../src/rules/img-no-size";
import { inputNavigates } from "../src/rules/input-navigates";
import { inputType } from "../src/rules/input-type";
import { inputZoomIos } from "../src/rules/input-zoom-ios";
import { invalidMessage } from "../src/rules/invalid-message";
import { justifiedText } from "../src/rules/justified-text";
import { keyActivation } from "../src/rules/key-activation";
import { keyboardTrap } from "../src/rules/keyboard-trap";
import { labelFor } from "../src/rules/label-for";
import { lang } from "../src/rules/lang";
import { langScript } from "../src/rules/lang-script";
import { langValid } from "../src/rules/lang-valid";
import { layoutTable } from "../src/rules/layout-table";
import { linkInText } from "../src/rules/link-in-text";
import { list } from "../src/rules/list";
import { liveRegionFilled } from "../src/rules/live-region-filled";
import { marquee } from "../src/rules/marquee";
import { meaningfulSequence } from "../src/rules/meaningful-sequence";
import { mediaAlternative } from "../src/rules/media-alternative";
import { metaRefresh } from "../src/rules/meta-refresh";
import { motionReduced } from "../src/rules/motion-reduced";
import { name } from "../src/rules/name";
import { nested } from "../src/rules/nested";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import { orientationLock } from "../src/rules/orientation-lock";
import { pasteBlocked } from "../src/rules/paste-blocked";
import { placeholderContrast } from "../src/rules/placeholder";
import { placeholderLabel } from "../src/rules/placeholder-label";
import { pointerCancel } from "../src/rules/pointer-cancel";
import { positiveTabindex } from "../src/rules/positive-tabindex";
import { reducedMotion } from "../src/rules/reduced-motion";
import { redundantEntry } from "../src/rules/redundant-entry";
import { reflow } from "../src/rules/reflow";
import { requiredMarker } from "../src/rules/required-marker";
import { requiredParent } from "../src/rules/required-parent";
import { role } from "../src/rules/role";
import { roleAllowed } from "../src/rules/role-allowed";
import { routeTitle } from "../src/rules/route-title";
import { safeArea } from "../src/rules/safe-area";
import { selectColors } from "../src/rules/select-colors";
import { serverImageMap } from "../src/rules/server-image-map";
import { skipLink } from "../src/rules/skip-link";
import { spellcheckCodes } from "../src/rules/spellcheck-codes";
import { statusMessage } from "../src/rules/status-message";
import { stickyHover } from "../src/rules/sticky-hover";
import { tableHeaders } from "../src/rules/table-headers";
import { target } from "../src/rules/target";
import { targetBlank } from "../src/rules/target-blank";
import { tdHeaders } from "../src/rules/td-headers";
import { textSpacing } from "../src/rules/text-spacing";
import { thScope } from "../src/rules/th-scope";
import { timedRedirect } from "../src/rules/timed-redirect";
import { title } from "../src/rules/title";
import { toolbarName } from "../src/rules/toolbar-name";
import { touchAction } from "../src/rules/touch-action";
import { transitionAll } from "../src/rules/transition-all";
import { unfocusableControl } from "../src/rules/unfocusable-control";
import { unreachableScroller } from "../src/rules/unreachable-scroller";
import { userSelect } from "../src/rules/user-select";
import { videoAutoplayMuted } from "../src/rules/video-autoplay-muted";
import { videoCaptions } from "../src/rules/video-captions";
import { videoInline } from "../src/rules/video-inline";
import { viewport } from "../src/rules/viewport";
import { viewportFont } from "../src/rules/viewport-font";
import { zoom } from "../src/rules/zoom";
import type { Issue, Rule, RuleContext, Target } from "../src/types";
import type { Made } from "./copy-kit";
import { issueOf, shownOf, stopAudit } from "./copy-kit";

type Case = {
  readonly rule: Rule;
  readonly html: string;
  readonly at?: string;
  readonly made?: Made;
  readonly issue?: () => Issue;
  readonly level?: Target;
  readonly width?: number;
  readonly head?: string;
  readonly setup?: () => void;
  readonly after?: () => void;
  readonly skip?: boolean;
  readonly title: string;
  readonly line: string;
  readonly sheet: readonly string[];
};

const ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

const ICON_BUTTON = [
  "display:inline-flex",
  "align-items:center",
  "justify-content:center",
  "width:32px",
  "height:32px",
  "padding:0",
  "border:0",
  "background:transparent;",
].join(";");

const BOX = [
  "display:inline-block",
  "width:16px",
  "height:16px",
  "padding:0",
  "margin:0",
  "appearance:none;",
].join(";");

const framed = (inner: string): string =>
  `<section style="background:#fff;padding:24px;font:16px/24px sans-serif">${inner}</section>`;

const PHONE = { height: 896, width: 414 };

const NARROW = 320;

const RU =
  "Мы делаем удобные инструменты для команд, которые проверяют доступность своих сайтов каждый день";

const ROWS =
  "<tr><td>Hobby</td><td>$0</td></tr><tr><td>Pro</td><td>$20</td></tr>";

const P1 = "<p>First mix the flour and the water in a bowl</p>";

const P2 = "<p>Then bake the dough for twenty minutes at most</p>";

const TALL =
  '<button style="display: block; width: 200px; height: 18px; padding: 0; border: 0; background: #ddd"></button>';

const refreshIssue = (): Issue => {
  const doc = new DOMParser().parseFromString(
    '<meta http-equiv="refresh" content="30; URL=\'index.html\'">',
    "text/html"
  );
  const result = metaRefresh.check?.(doc.documentElement, {
    doc,
    target: "aa",
  } as unknown as RuleContext);
  const found = Array.isArray(result) ? result[0] : result;

  if (found === undefined || found === null) {
    throw new Error("no refresh finding");
  }

  return { ...found, el: document.documentElement, first: 0, key: "refresh" };
};

const LONG = "This paragraph holds an order number people copy";

const ELLIPSIS = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";

const LONG_NAME =
  "quarterly-report-with-a-very-long-file-name-that-never-ends.pdf";

const PING =
  "<style>@keyframes ping { 75%, 100% { transform: scale(2) } } .animate-ping, .pinging { animation: ping 1s infinite }</style>";

const BOTTOM = "position: fixed; left: 0; right: 0; bottom: 0; height: 48px";

const TOP = "position: fixed; left: 0; right: 0; top: 0; height: 40px";

const MARK = "data-card-test";

const KEEP = "Fine if something else shows focus";

const SKIP = "// or tabIndex={-1} to skip it";

const addHead = (tag: string, props: Record<string, string>): void => {
  const el = document.createElement(tag);

  Object.assign(el, props);
  el.setAttribute(MARK, "");
  document.head.append(el);
};

const LINKS = Array.from(
  { length: 5 },
  (_, index) => `<a href="/p${index}">page ${index}</a>`
).join("");

const ARIA_KEYSHORTCUTS_HTML = [
  ["alias", "Ctrl+S"],
  ["case", "control+k"],
  ["empty", "Control++"],
  ["keys", "Control+A+B"],
  ["modifiers", "Shift+Control"],
  ["order", "S+Shift"],
  ["shifted", "Shift+%"],
]
  .map(
    ([id, keys]) =>
      `<button id="${id}" aria-keyshortcuts="${keys}">Save</button>`
  )
  .join("");

const DL_HTML =
  '<dl id="list"><dt>a</dt><dd>b</dd><p>c</p></dl><div><dt id="term">html</dt></div>';

const NON_TEXT_CONTRAST_HTML = framed(
  [
    `<button type="button" id="icon" aria-label="Close" style="${ICON_BUTTON}color:#a1a1aa">${ICON}</button>`,
    `<input type="checkbox" id="box" aria-label="Accept" style="${BOX}border:1px solid #d4d4d8;background:#fff">`,
    `<div style="background:linear-gradient(#fff,#222);padding:8px"><button type="button" id="gradient" role="checkbox" aria-checked="false" aria-label="A" style="${BOX}border:1px solid #ddd;background:transparent"></button></div>`,
    `<a href="/github" id="mark" aria-label="GitHub" style="${ICON_BUTTON}color:#c9d1d9">${ICON}</a>`,
  ].join("")
);

const CASES: readonly Case[] = [
  {
    at: "#alias",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Screen readers say it as written",
    rule: ariaKeyshortcuts,
    sheet: ["− Ctrl+S", "+ Control+S"],
    title: "Shortcut uses an unknown modifier",
  },
  {
    at: "#case",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Key names are case-sensitive",
    rule: ariaKeyshortcuts,
    sheet: ["− control+k", "+ Control+k", "// fine if readers say it right"],
    title: "Shortcut key name has the wrong case",
  },
  {
    at: "#empty",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Write the plus key as a word",
    rule: ariaKeyshortcuts,
    sheet: ["− Control++", "+ Control+Plus"],
    title: "Shortcut has an empty key",
  },
  {
    at: "#keys",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Each shortcut takes a single key",
    rule: ariaKeyshortcuts,
    sheet: ["− Control+A+B", "+ Control+…", "// a space separates shortcuts"],
    title: "Shortcut has two non-modifier keys",
  },
  {
    at: "#modifiers",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "The key goes last, after these",
    rule: ariaKeyshortcuts,
    sheet: ["− Shift+Control", "+ Shift+Control+…"],
    title: "Shortcut has only modifier keys",
  },
  {
    at: "#order",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Read out in the order written",
    rule: ariaKeyshortcuts,
    sheet: ["− S+Shift", "+ Shift+S"],
    title: "Shortcut lists a modifier after the key",
  },
  {
    at: "#shifted",
    html: ARIA_KEYSHORTCUTS_HTML,
    line: "Most layouts already shift for it",
    rule: ariaKeyshortcuts,
    sheet: ["Shift+%", "// fine if your layout types it"],
    title: "Shortcut names a shifted character",
  },
  {
    at: "#t",
    html: '<div id="t" aria-busy="value">x</div>',
    line: "Browsers read it as not busy",
    rule: ariaValue,
    sheet: [
      '− aria-busy="value"',
      '+ aria-busy="false"',
      '// or "true" while it loads',
    ],
    title: "Invalid aria-busy value",
  },
  {
    at: "#list",
    html: DL_HTML,
    line: "A dl holds only dt, dd and div",
    rule: dl,
    sheet: ["<p>…</p>", "// or move it out of the list"],
    title: "Child <p> isn't <dt> or <dd>",
  },
  {
    at: "#term",
    html: DL_HTML,
    line: "Some screen readers drop the term",
    rule: dl,
    sheet: ["+ <dl><dt>…</dt><dd>…</dd></dl>"],
    title: "Not inside a <dl>",
  },
  {
    at: "#t",
    html: '<h3>Heading 3</h3><h5 id="t">Heading 5</h5>',
    line: "Moved up to the next level",
    rule: headingOrder,
    sheet: ["− <h5>", "+ <h4>", "// fine if it really sits deeper"],
    title: "Heading level jumps from h3 to h5",
  },
  {
    at: "#t",
    html: '<label>Phone <input id="t" autocomplete="tel"></label>',
    line: "Field asks for a phone number",
    rule: inputType,
    sheet: ['+ type="tel"'],
    title: "Phones open the letter keyboard",
  },
  {
    at: "html",
    html: "<p>Bonjour</p>",
    line: "Only lang counts in HTML",
    rule: lang,
    setup: () => {
      document.documentElement.setAttribute("lang", "fr-CA");
      document.documentElement.setAttribute("xml:lang", "en-CA");
    },
    sheet: ['− xml:lang="en-CA"', '+ xml:lang="fr-CA"', "// or drop xml:lang"],
    title: "Lang and xml:lang disagree",
  },
  {
    after: () => {
      document
        .querySelector("#host")
        ?.insertAdjacentHTML(
          "beforeend",
          '<div id="t" role="status">draft saved</div>'
        );
    },
    at: "#t",
    html: '<div id="host"></div>',
    line: "Screen readers often skip it",
    rule: liveRegionFilled,
    sheet: [
      '+ <div role="status"></div>',
      "// mount on load, then later:",
      '+ status.textContent = "draft saved"',
    ],
    title: "Live region arrives with its message",
  },
  {
    at: "#icon",
    html: NON_TEXT_CONTRAST_HTML,
    line: "Darkened just enough to pass",
    rule: nonTextContrast,
    sheet: ["− [#a1a1aa] #a1a1aa 2.56:1", "+ [#93939c] #93939c 3.04:1"],
    title: "Icon contrast 2.56:1, needs 3:1",
  },
  {
    at: "#box",
    html: NON_TEXT_CONTRAST_HTML,
    line: "Darkened the border just enough",
    rule: nonTextContrast,
    sheet: ["− [#d4d4d8] #d4d4d8 1.47:1", "+ [#939397] #939397 3.06:1"],
    title: "Control contrast 1.47:1, needs 3:1",
  },
  {
    at: "#gradient",
    html: NON_TEXT_CONTRAST_HTML,
    line: "It sits on a gradient",
    rule: nonTextContrast,
    sheet: ["− [#dddddd] #dddddd", "// check the edge at both ends"],
    title: "Border contrast unknown, needs 3:1",
  },
  {
    at: "#mark",
    html: NON_TEXT_CONTRAST_HTML,
    line: "It may be a logo, which is exempt",
    rule: nonTextContrast,
    sheet: ["− [#c9d1d9] #c9d1d9", "// fine if it is a brand mark"],
    title: "Icon contrast unknown, needs 3:1",
  },
  {
    at: "#first",
    html: '<style>div#first:hover + div#second { display: block; }</style><div id="first">Open</div><div id="second" style="display:none">Menu</div>',
    line: "Kept to devices that can hover",
    rule: stickyHover,
    sheet: [
      "+ @media (hover: hover) {",
      "+   div#first:hover + div#second {…}",
      "+ }",
      "// open it on tap or focus too",
    ],
    title: "Hover state sticks after a tap",
  },
  {
    at: "#one",
    html: '<div id="one" role="toolbar"><button>B</button></div><div role="toolbar"><button>I</button></div>',
    line: "Read out as just “toolbar”",
    rule: toolbarName,
    sheet: ['+ aria-label="…"', "// name it by what it controls"],
    title: "No name to tell 2 toolbars apart",
  },
  {
    at: "#one",
    html: '<div id="one" role="separator" tabindex="0" aria-valuenow="50" style="height:9px"></div><div role="separator" tabindex="0" aria-valuenow="50" style="height:9px"></div>',
    line: "Read out as just “separator”",
    rule: toolbarName,
    sheet: ['+ aria-label="…"', "// name it by the pane it resizes"],
    title: "No name to tell 2 splitters apart",
  },
  {
    at: "#video",
    html: '<video id="video" autoplay muted width="40" height="20"></video>',
    line: "Kept in place on the page",
    rule: videoInline,
    sheet: ["+ playsinline"],
    title: "Plays full screen on iPhone",
  },
  {
    at: "html",
    html: "",
    line: "Spoken words can fire it",
    made: { data: { element: "the page", key: "j" }, tier: "review" },
    rule: characterShortcuts,
    sheet: ["// let people turn it off or remap", "// or require Ctrl or Alt"],
    title: 'Pressing "j" alone triggers a shortcut',
  },
  {
    at: "#lang",
    html: '<select id="lang"><option>en</option></select>',
    line: "Fine if the page warns beforehand",
    made: {
      data: { cause: "change", element: "select#lang", kind: "route" },
      tier: "review",
    },
    rule: contextChange,
    sheet: ["+ <button>Apply</button>", "// and route only on its click"],
    title: "Changing it changes the route",
  },
  {
    at: "#jump",
    html: '<button id="jump">jump</button>',
    line: "Keyboard users lose their place",
    made: {
      data: { cause: "focus", element: "button#jump", kind: "focus" },
      tier: "review",
    },
    rule: contextChange,
    sheet: ["// move focus on click or key only"],
    title: "Tabbing here moves focus elsewhere",
  },
  {
    at: "#actions",
    html: '<button id="actions">actions</button>',
    line: "Closed on Escape, focus returned",
    made: {
      data: { element: "button#actions", popup: "menu" },
      tier: "review",
    },
    rule: escapeClose,
    sheet: [
      '− aria-expanded="true"',
      '+ aria-expanded="false"',
      "// then focus this button again",
    ],
    title: "Escape leaves the menu open",
  },
  {
    at: "#pop",
    html: '<a id="pop" href="/x">pop</a>',
    line: "Moved the handler to click",
    made: { data: { element: "a#pop", kind: "window" }, tier: "certain" },
    rule: focusNavigation,
    sheet: ["− onFocus={…}", "+ onClick={…}"],
    title: "Tabbing here opens a new window",
  },
  {
    at: "html",
    html: "",
    line: "Sets the screen reader voice",
    made: { data: { problem: "missing", value: "" }, tier: "certain" },
    rule: lang,
    sheet: ['+ <html lang="en">', "// if the page is in English"],
    title: "No page language",
  },
  {
    at: "#bill",
    html: '<input id="bill">',
    line: "Typed as “street address” earlier",
    made: {
      data: { address: "yes", element: "input#bill", was: "Street address" },
      tier: "review",
    },
    rule: redundantEntry,
    sheet: [
      "+ <label>",
      '+   <input type="checkbox">',
      "+   Same as shipping",
      "+ </label>",
      "// or prefill the field",
    ],
    title: "Asks again for data already entered",
  },
  {
    html: '<img id="a" src="/a.jpg" alt="IMG_2041.jpg">',
    line: "Replaced with what it shows",
    rule: altText,
    sheet: ['+ alt="…"', '// or alt="" if decorative'],
    title: "Alt text is a file name",
  },
  {
    html: '<div id="a"><div id="o" aria-owns="a">x</div></div>',
    line: "It already sits inside that one",
    rule: ariaOwns,
    sheet: ['aria-owns="a"', "// check the accessibility tree"],
    title: "Aria-owns points at its own ancestor",
  },
  {
    at: "#a",
    html: '<div id="a">news</div>',
    line: "Found no control that pauses it",
    made: { data: { element: "div#news", seconds: 6 }, tier: "review" },
    rule: autoAdvance,
    sheet: ["+ <button>Pause</button>"],
    title: "Changes by itself with no way to pause",
  },
  {
    html: '<p id="a" style="width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:14px/20px sans-serif">Quarterly revenue report for the northern region with every store</p>',
    line: "No title, tooltip or link shows it",
    rule: clippedText,
    sheet: ['+ title="…"', "// or let the box grow with it"],
    title: "Ellipsis hides text, no way to read it",
  },
  {
    html: '<p id="a" style="color:hsl(220 9% 60%);background:#fff;font-size:14px">Email address</p>',
    line: "Darkened just enough to pass",
    rule: contrast,
    sheet: ["− [#9096a2] #9096a2 2.97:1", "+ [#707682] #707682 4.56:1"],
    title: "Text contrast 2.97:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#fff;background:#d97706;font-size:14px">Upgrade now</p>',
    line: "Darkened, no lighter color passes",
    rule: contrast,
    sheet: ["− [#ffffff] #ffffff 3.18:1", "+ [#292929] #292929 4.56:1"],
    title: "Text contrast 3.18:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#333;background:#7a7a7a;font-size:14px">Terms apply</p>',
    level: "aaa",
    line: "Text color alone can't fix this",
    rule: contrast,
    sheet: ["− [#333333] #333333 2.94:1", "// make the background lighter"],
    title: "Text contrast 2.94:1, needs 7:1",
  },
  {
    html: '<p id="a" style="color:rgb(0 0 0 / 0.45);background:#fff;font-size:14px">Optional</p>',
    line: "Made opaque, darkened just enough",
    rule: contrast,
    sheet: ["− [#8c8c8c] #8c8c8c 3.35:1", "+ [#767676] #767676 4.54:1"],
    title: "Text contrast 3.35:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#000;-webkit-text-fill-color:#969696;background:#fff;font-size:14px">Launch</p>',
    line: "Darkened, on -webkit-text-fill-color",
    rule: contrast,
    sheet: ["− [#969696] #969696 2.95:1", "+ [#767676] #767676 4.54:1"],
    title: "Text contrast 2.95:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#aaa;background:#fff;font-size:24px">Pricing</p>',
    line: "24 px counts as large text",
    rule: contrast,
    sheet: ["− [#aaaaaa] #aaaaaa 2.32:1", "+ [#949494] #949494 3.03:1"],
    title: "Text contrast 2.32:1, needs 3:1",
  },
  {
    html: '<p id="a" style="color:oklch(0.62 0.03 250);background:#fff;font-size:14px">Updated</p>',
    line: "Darkened just enough, hue kept",
    rule: contrast,
    sheet: [
      "− [#798898] oklch(62.0% 0.030 250) 3.62:1",
      "+ [#697887] oklch(56.5% 0.030 250) 4.52:1",
    ],
    title: "Text contrast 3.62:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:lab(58 -2 -8);background:#fff;font-size:14px">Pro plan</p>',
    line: "Darkened just enough, hue kept",
    rule: contrast,
    sheet: [
      "− [#828d99] lab(58 -2 -8) 3.37:1",
      "+ [#6c7783] lab(49.4 -2 -8) 4.56:1",
    ],
    title: "Text contrast 3.37:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:lch(58 8 250);background:#fff;font-size:14px">Pro plan</p>',
    line: "Darkened just enough, hue kept",
    rule: contrast,
    sheet: [
      "− [#818d98] lch(58 8 250) 3.38:1",
      "+ [#6b7782] lch(49.3 8 250) 4.57:1",
    ],
    title: "Text contrast 3.38:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:oklab(0.64 -0.005 -0.02);background:#fff;font-size:14px">Pro plan</p>',
    line: "Darkened just enough, hue kept",
    rule: contrast,
    sheet: [
      "− [#848d99] oklab(64.0% -0.005 -0.02) 3.35:1",
      "+ [#6e7682] oklab(56.4% -0.005 -0.02) 4.58:1",
    ],
    title: "Text contrast 3.35:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:color(display-p3 0.55 0.55 0.6);background:#fff;font-size:14px">Caption</p>',
    line: "Darkened just enough, P3 kept",
    rule: contrast,
    sheet: [
      "− [#8c8c9a] display-p3 .550 .550 .600 3.31:1",
      "+ [#757582] display-p3 .457 .457 .506 4.54:1",
    ],
    title: "Text contrast 3.31:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#62666d;background:#08090a;font-size:12px">Features</p>',
    line: "Lightened just enough to pass",
    rule: contrast,
    sheet: ["− [#62666d] #62666d 3.45:1", "+ [#757980] #757980 4.55:1"],
    title: "Text contrast 3.45:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#000;background:#444;font-size:14px">Badge</p>',
    line: "Lightened, no darker color passes",
    rule: contrast,
    sheet: ["− [#000000] #000000 2.15:1", "+ [#b1b1b1] #b1b1b1 4.54:1"],
    title: "Text contrast 2.15:1, needs 4.5:1",
  },
  {
    html: '<p id="a" style="color:#777;background:#fff;font-size:14px;text-shadow:#000 0 0 0">Badge</p>',
    line: "Its shadow shows at the letter edges",
    rule: contrast,
    sheet: ["− [#777777] #777777 4.47:1", "+ [#767676] #767676 4.54:1"],
    title: "Text contrast 4.47:1, needs 4.5:1",
  },
  {
    html: '<div style="background:url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7) #fff"><p id="a" style="color:#fff;font-size:14px">Hero title</p></div>',
    line: "Text sits on an image or gradient",
    rule: contrast,
    sheet: ["− [#ffffff] #ffffff", "// check the weakest spot by eye"],
    title: "Text contrast unknown, needs 4.5:1",
  },
  {
    at: "#a",
    html: '<li id="a">item</li>',
    line: "No single-click way found nearby",
    made: { data: { element: "li" }, tier: "review" },
    rule: dragging,
    sheet: [
      "+ <button>Move up</button>",
      "+ <button>Move down</button>",
      "// fine if a menu moves it too",
    ],
    title: "Works only by dragging",
  },
  {
    at: "#a",
    html: '<button id="a" type="button">Docs</button>',
    line: "Made a link, so new tabs work",
    made: { data: { element: "button" }, tier: "improve" },
    rule: fakeLink,
    sheet: ['− <button type="button">', '+ <a href="…">'],
    title: "Opens a page but isn't a link",
  },
  {
    at: "#a",
    html: '<button id="a">under</button>',
    line: "The header sits on top of it",
    made: {
      data: { bar: "header", cover: "header", edge: "top", share: "9/9" },
      level: "aa",
      tier: "certain",
      wcag: "2.4.11",
    },
    rule: focusObscured,
    sheet: ["+ scroll-padding-top: …;", "// use the header's height for …"],
    title: "Fully covered when it gets focus",
  },
  {
    html: '<div aria-hidden="true"><button id="a">Play</button></div>',
    line: "Tab stops on it, nothing is read",
    rule: hiddenFocus,
    sheet: [
      "− <div aria-hidden>",
      "// or keep it and skip Tab here",
      "+ <button tabIndex={-1}>",
    ],
    title: "Focusable but aria-hidden",
  },
  {
    html: '<input id="a" type="email" aria-label="Email" style="font-size:13px">',
    line: "Enlarged so Safari skips the zoom",
    rule: inputZoomIos,
    sheet: ["− font-size: 13px;", "+ font-size: 16px;"],
    title: "Font 13 px, needs 16 px on iPhone",
  },
  {
    html: `<p id="a" lang="en">${RU}</p>`,
    line: "Read aloud with an English voice",
    rule: langScript,
    sheet: ['+ lang="…"', "// or set it on that passage only"],
    title: 'Cyrillic text in lang="en"',
  },
  {
    at: "#a",
    html: '<div id="a">moving</div>',
    line: "Stops after 2 loops",
    made: { data: { kind: "loop 2" }, tier: "review" },
    rule: marquee,
    sheet: ["// time it, fine if under 5 s"],
    title: "Scrolling text may move longer than 5 s",
  },
  {
    html: '<script>screen.orientation.lock("landscape")</script><p id="a">x</p>',
    line: "Found in a script on the page",
    rule: orientationLock,
    sheet: ["screen.orientation.lock()", "// fine if one way is essential"],
    title: "May lock the screen orientation",
  },
  {
    html: '<div id="a" style="width:600px">wide content</div>',
    line: "This part is 600 px wide",
    rule: reflow,
    sheet: ["+ max-width: 100%;", "// fine if it needs 2D scrolling"],
    title: "Page scrolls sideways at 320 px",
    width: NARROW,
  },
  {
    html: '<form><button id="a" aria-expanded="false">More</button></form>',
    line: "Kept from submitting the form",
    rule: buttonType,
    sheet: ['+ type="button"', "// or submit, if it sends the form"],
    title: "Without a type, a click submits the form",
  },
  {
    html: `<div style="width:200px"><span id="a" style="${ELLIPSIS}">${LONG_NAME}</span></div>`,
    line: "Made a block, so the ellipsis works",
    rule: deadEllipsis,
    sheet: ["+ display: block;", "+ overflow: hidden;"],
    title: "Long text sticks out, no ellipsis",
  },
  {
    html: `<p id="a" style="width:200px;text-overflow:ellipsis;white-space:nowrap">${LONG_NAME}</p>`,
    line: "Clipped, so the ellipsis shows",
    rule: deadEllipsis,
    sheet: ["+ overflow: hidden;"],
    title: "Long text sticks out, no ellipsis",
  },
  {
    html: `<div id="a" style="display:flex;width:200px;${ELLIPSIS}">${LONG_NAME}</div>`,
    line: "Moved to the text, flex boxes skip it",
    rule: deadEllipsis,
    sheet: ["+ <span>…</span>", "// with the ellipsis and min-width: 0"],
    title: "Long text is cut with no ellipsis",
  },
  {
    html: `<div style="display:flex;width:200px"><div class="cell"><p id="a" style="${ELLIPSIS}">${LONG_NAME}</p></div></div>`,
    line: "Allowed the item around it to shrink",
    rule: deadEllipsis,
    sheet: ["+ min-width: 0;", "// on div.cell"],
    title: "Long text sticks out, no ellipsis",
  },
  {
    html: '<div style="height:4000px"></div><div style="position:fixed;inset:0;background:#0008"><div id="a" role="dialog" aria-modal="true" aria-label="Edit">Edit</div></div>',
    line: "Locked while the dialog is open",
    rule: dialogScroll,
    sheet: [
      '+ html:has([aria-modal="true"]) {',
      "+   overflow: hidden;",
      "+ }",
      "// scrollbar-gutter: stable avoids a jump",
    ],
    title: "Page still scrolls behind this dialog",
  },
  {
    html: '<div style="color-scheme: light dark"><select id="a" style="color: #333" aria-label="a"><option>one</option></select></div>',
    line: "Text color is set, background isn't",
    rule: selectColors,
    sheet: ["+ background-color: …;"],
    title: "Options can turn light on light",
  },
  {
    html: `<table id="a"><tbody>${ROWS}</tbody></table>`,
    line: "Cells are read with no column name",
    rule: tableHeaders,
    sheet: ['+ <th scope="col">…</th>', "// fine if it only places content"],
    title: "Data table has no header cells",
  },
  {
    html: '<div id="a" style="height:100px;overflow:auto;touch-action:none"><div style="height:400px">tall</div></div>',
    line: "Touch scrolls this box again",
    rule: touchAction,
    sheet: [
      "− touch-action: none;",
      "+ touch-action: manipulation;",
      "// keep none on gesture areas only",
    ],
    title: "Touch-action blocks scrolling here",
  },
  {
    head: '<meta name="viewport" content="width=1024">',
    html: "<p>page</p>",
    line: "Matched to the phone's width",
    rule: viewport,
    sheet: ["− width=1024", "+ width=device-width"],
    title: "Viewport lacks width=device-width",
  },
  {
    at: "body",
    html: "",
    line: "Offset by the header's height",
    made: {
      data: { cover: "header", margin: 60, overlap: 48, target: "h2" },
      tier: "improve",
    },
    rule: anchorUnderHeader,
    sheet: ["+ scroll-margin-top: 60px;"],
    title: "Sticky header covers the jump target",
  },
  {
    html: '<div role="tab">Tab</div>',
    line: "Nothing around it has a role",
    rule: requiredParent,
    sheet: ['+ <div role="tablist">', "// wrap every tab in it"],
    title: "No tablist parent",
  },
  {
    html: '<div role="row"><span role="cell">x</span></div>',
    line: "Nothing around it has a role",
    rule: requiredParent,
    sheet: ['+ <div role="table">', "// or grid, treegrid, rowgroup"],
    title: "No table, grid or other allowed parent",
  },
  {
    html: '<input autocomplete="badterm">',
    line: "Not in the HTML autofill list",
    rule: autocomplete,
    sheet: ["// fine if it's a custom value"],
    title: 'Unknown autocomplete "badterm"',
  },
  {
    html: '<input autocomplete="webauthn email">',
    line: "Reordered so browsers accept it",
    rule: autocomplete,
    sheet: [
      '− autocomplete="webauthn email"',
      '+ autocomplete="email webauthn"',
    ],
    title: "Autocomplete tokens out of order",
  },
  {
    html: '<input autocomplete="address-line1 address-line2">',
    line: "Split, one name per input",
    rule: autocomplete,
    sheet: [
      "− address-line1 address-line2",
      "+ address-line1",
      "+ address-line2",
      "// one token per input",
    ],
    title: "Autocomplete names two fields",
  },
  {
    html: "",
    line: "Scrollbars and fields stay light",
    rule: colorScheme,
    setup: () => {
      document.documentElement.style.backgroundColor = "#09090b";
    },
    sheet: ["+ color-scheme: dark;", "// on :root, or in a meta tag"],
    title: "Dark page, light scrollbars and fields",
  },
  {
    html: '<span style="position: relative; display: inline-block"><button>Close</button><footer class="footer" style="position: absolute; inset: 0"></footer></span>',
    line: "Clicks now pass through to it",
    rule: coveredControl,
    sheet: [
      "+ footer.footer {",
      "+   pointer-events: none;",
      "+ }",
      "// or move it off the button",
    ],
    title: "Another element covers it",
  },
  {
    html: '<label for="kraken">Kraken</label><input id="kraken"><input id="kraken"><input id="kraken">',
    line: "Only the first one gets the label",
    rule: dupId,
    sheet: ['for="kraken"', "// fine if that one is meant"],
    title: "3 elements share this id",
  },
  {
    html: '<div style="background: #fff; padding: 20px"><input aria-label="Quantity" style="border: 1px solid #e5e7eb; background: #fff"></div>',
    line: "No label, only its border shows it",
    rule: fieldBoundary,
    sheet: [
      "− [#e5e7eb] #e5e7eb 1.23:1",
      "+ [#929497] #929497 3.04:1",
      "// or add a visible label",
    ],
    title: "Field border contrast 1.23:1, needs 3:1",
  },
  {
    at: "body",
    html: "",
    line: "No style or script reacts to focus",
    made: { tier: "certain" },
    rule: focusVisible,
    sheet: [
      "+ :focus-visible {",
      "+   outline: 2px solid currentColor;",
      "+   outline-offset: 2px;",
      "+ }",
    ],
    title: "No visible focus style",
  },
  {
    at: "body",
    html: "",
    line: "Couldn't prove no style reacts",
    made: { tier: "review" },
    rule: focusVisible,
    sheet: ["// tab to it and look for a change"],
    title: "Nothing visibly changes on focus",
  },
  {
    at: "body",
    html: "",
    line: "Must hide without moving pointer",
    made: { data: { content: "div", kinds: "dismissible" }, tier: "certain" },
    rule: hoverContent,
    sheet: ["// hide it on Escape, keep focus"],
    title: "Hover content ignores Escape",
  },
  {
    at: "body",
    html: "",
    line: "Zoomed-in users must move onto it",
    made: { data: { content: "div", kinds: "hoverable" }, tier: "certain" },
    rule: hoverContent,
    sheet: ["// keep it open while it's hovered"],
    title: "Hover content closes on the way to it",
  },
  {
    at: "body",
    html: "",
    line: "Trigger was still hovered",
    made: { data: { content: "div", kinds: "persistent" }, tier: "certain" },
    rule: hoverContent,
    sheet: ["// keep until hover or focus leave"],
    title: "Hover content disappears on its own",
  },
  {
    html: '<input id="violation43" aria-invalid="true" aria-describedby="violation43-ref"><div id="violation43-ref" hidden>Wrong</div>',
    line: "Its linked message is hidden",
    rule: invalidMessage,
    sheet: [
      '− <div id="violation43-ref" hidden>',
      '+ <div id="violation43-ref">',
      "// show it while it's invalid",
    ],
    title: "Marked invalid with no error message",
  },
  {
    html: '<input id="email" aria-invalid="true">',
    line: "No visible text is linked to it",
    rule: invalidMessage,
    sheet: ['+ aria-describedby="email-error"', '+ <p id="email-error">…</p>'],
    title: "Marked invalid with no error message",
  },
  {
    html: '<article lang="english">Hello there</article>',
    line: "Swapped the name for its code",
    rule: langValid,
    sheet: ['− lang="english"', '+ lang="en"'],
    title: 'Invalid lang value "english"',
  },
  {
    html: '<p lang="eng">Hello there</p>',
    line: "Swapped for the two-letter code",
    rule: langValid,
    sheet: ['− lang="eng"', '+ lang="en"'],
    title: 'Invalid lang value "eng"',
  },
  {
    html: '<p lang="xyz">Hello there</p>',
    line: "Not in the language registry yet",
    rule: langValid,
    sheet: ['lang="xyz"', "// fine if newly registered"],
    title: 'Unknown lang value "xyz"',
  },
  {
    html: `<div style="display: flex; flex-direction: row-reverse; gap: 8px">${P1}${P2}</div>`,
    line: "Screen readers follow the source",
    rule: meaningfulSequence,
    sheet: ["// reorder the source, not the css"],
    title: "Visual order differs from source order",
  },
  {
    at: "body",
    html: "",
    line: "A real paste left it unchanged",
    made: { data: { element: "input", split: "no" }, tier: "certain" },
    rule: pasteBlocked,
    sheet: ["// remove the handler blocking it"],
    title: "Paste is blocked",
  },
  {
    at: "body",
    html: "",
    line: "Spread the code over all boxes",
    made: { data: { element: "input", split: "yes" }, tier: "review" },
    rule: pasteBlocked,
    sheet: ["// or use one input with", '+ autocomplete="one-time-code"'],
    title: "Pasting a code fills only one box",
  },
  {
    html: '<label for="r">Email *</label><input id="r">',
    line: "Not announced to screen readers",
    rule: requiredMarker,
    sheet: ["+ <input required>", '// or aria-required="true"'],
    title: "Required in the label only",
  },

  {
    html: `${TALL}${TALL}`,
    line: "Only the height falls short",
    rule: target,
    sheet: ["+ min-height: 24px;", "// or keep 24 px clear around it"],
    title: "Target 200×18, needs 24×24 px",
  },
  {
    html: '<div style="transition: all 0.2s ease-in-out">iOS</div>',
    line: "Named only what should animate",
    rule: transitionAll,
    sheet: [
      "− transition: all 0.2s ease-in-out;",
      "// list only the properties that change",
    ],
    title: "Transition: all animates every property",
  },
  {
    html: '<style>.hero { font-size: 4vw }</style><h1 class="hero">Hero</h1>',
    line: "Mixed in rem so zoom grows it",
    rule: viewportFont,
    sheet: [
      "− font-size: 4vw;",
      "+ font-size: calc(1rem + 2vw);",
      "// fine if a media query adds rem",
    ],
    title: "Viewport-unit font size ignores zoom",
  },
  {
    at: "#a",
    html: '<input id="a" role="combobox" aria-label="City" aria-activedescendant="o1"><div id="lb" role="listbox"><div id="o1" role="option">Kyiv</div></div>',
    line: "The field doesn't link its list",
    rule: ariaActivedescendant,
    sheet: ['+ aria-controls="lb"'],
    title: "Active item is outside this widget",
  },
  {
    at: "#a",
    html: '<div id="a" aria-label="Price">€100 / €1</div>',
    line: "A div is generic and takes no name",
    rule: ariaProhibited,
    sheet: ["aria-label", "// or give the div a role"],
    title: "Aria-label ignored here",
  },
  {
    at: "#shippingAddress",
    html: '<form><input id="shippingAddress"><input id="b" type="email"></form>',
    line: "Label asks for the user's own data",
    rule: autocompleteMissing,
    sheet: [
      '+ autocomplete="street-address"',
      "// skip if it's someone else's",
    ],
    title: 'Needs autocomplete="street-address"',
  },
  {
    at: "#a",
    html: '<div id="a" role="slider" tabindex="0" aria-label="volume" aria-valuenow="5"></div>',
    line: "Pressed twice, nothing happened",
    made: { data: { key: "ArrowRight", now: "5", role: "slider" } },
    rule: compositeKeys,
    sheet: [
      '− aria-valuenow="5"',
      '+ aria-valuenow="…"',
      "// step it on arrows, Home and End",
    ],
    title: "ArrowRight doesn't change the value",
  },
  {
    at: "#a",
    html: '<a id="a" href="/docs" aria-disabled="true" style="cursor: pointer">Docs</a>',
    line: "Dropped while it can't be used",
    rule: cursorDisabled,
    sheet: [
      "− cursor: pointer;",
      "+ cursor: default;",
      '// on [aria-disabled="true"]',
    ],
    title: "Disabled but shows a pointer cursor",
  },
  {
    at: "#a",
    html: '<table><caption id="a"></caption><tr><td>1</td></tr></table>',
    line: "A script may fill it in later",
    rule: emptyCaption,
    sheet: ["+ <caption>…</caption>", "// or remove the empty caption"],
    title: "Empty table caption",
  },
  {
    at: "#a",
    html: '<div id="a"></div>',
    line: "The riskiest kind of flash",
    made: { data: { area: 90_000, kind: "red", rate: 4 } },
    rule: flashes,
    sheet: ["// slow it or shrink the area"],
    title: "Red flashes more than 3 times a second",
  },
  {
    at: "#a",
    html: '<button id="a">Go</button>',
    line: "Focus ring is only a box-shadow",
    made: { data: {} },
    rule: forcedFocus,
    sheet: [
      "+ outline: 2px solid transparent;",
      "// add it next to the box-shadow",
    ],
    title: "Focus disappears in high contrast mode",
  },
  {
    at: "#a",
    html: '<style>.h:hover { font-weight: 700 }</style><p>Read <a id="a" class="h" href="/docs">the docs</a> first.</p>',
    line: "Kept the resting weight on hover",
    rule: hoverShift,
    sheet: [
      "− font-weight: 700;",
      "+ font-weight: 400;",
      "// mark hover with an underline",
    ],
    title: "Bold on hover shifts nearby text",
  },
  {
    at: "#a",
    html: `<p id="a" style="text-align: justify; width: 160px">${"Words spread out to fill each line. ".repeat(4)}</p>`,
    level: "aaa",
    line: "Leaves uneven gaps between words",
    rule: justifiedText,
    sheet: [
      "− text-align: justify;",
      "+ text-align: start;",
      "// fine if readers can turn it off",
    ],
    title: "Justified text",
  },
  {
    at: "#a",
    html: '<video id="a" controls src="/clip.mp4"></video>',
    line: "No description or transcript near",
    rule: mediaAlternative,
    sheet: [
      '+ <track kind="descriptions"',
      '+   src="descriptions.vtt"',
      '+   srclang="en">',
      "// or a transcript next to it",
      "// fine if the sound says it all",
    ],
    title: "Audio description may be missing",
  },
  {
    at: "#a",
    html: '<style>.p::placeholder { color: #aaaaaa; opacity: 1 }</style><input id="a" class="p" placeholder="search" style="background: #ffffff; color: #000000; font: 16px sans-serif; width: 200px; height: 32px">',
    line: "Darkened just enough, on ::placeholder",
    rule: placeholderContrast,
    sheet: ["− [#aaaaaa] #aaaaaa 2.32:1", "+ [#767676] #767676 4.54:1"],
    title: "Placeholder contrast 2.32:1, needs 4.5:1",
  },
  {
    at: "#a",
    html: '<span id="a" role="lnik">Docs</span>',
    line: "Read as plain text for now",
    rule: role,
    sheet: ['− role="lnik"', '+ role="link"'],
    title: 'Unknown role "lnik"',
  },
  {
    at: "#a",
    html: '<a href="/map"><img id="a" ismap alt="Map" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20"></a>',
    line: "Keys reach only one destination",
    rule: serverImageMap,
    sheet: ["ismap", "// add a text link per destination"],
    title: "Server-side image map",
  },
  {
    at: "#a",
    html: '<div lang="en"><a id="a" href="https://example.com/" target="_blank">Docs</a></div>',
    level: "aaa",
    line: "Said in its name",
    rule: targetBlank,
    sheet: [
      '+ <span class="sr-only">',
      "+   (opens in a new tab)",
      "+ </span>",
      '// or drop target="_blank"',
    ],
    title: "Opens a new tab without saying so",
  },
  {
    at: "#a",
    html: '<div id="a" role="button">Save</div>',
    line: "Not focusable, so Tab skips it",
    made: { data: { element: "div", role: "button" } },
    rule: unfocusableControl,
    sheet: [
      '− <div role="button">…</div>',
      '+ <button type="button">…</button>',
      "// or tabIndex={0} with key events",
    ],
    title: "Click works, keyboard can't reach it",
  },
  {
    at: "html",
    head: '<meta name="viewport" content="width=device-width, maximum-scale=1.0">',
    html: "",
    line: "Removed the cap on pinch zoom",
    rule: zoom,
    sheet: ["maximum-scale=1.0", "// keep the rest of content"],
    title: "Maximum-scale=1.0 blocks zoom",
  },
  {
    html: '<button aria-sort="">Sort by year</button>',
    line: "A button can't carry sort state",
    rule: ariaAllowed,
    sheet: ['aria-sort=""', "// or use a role that supports it"],
    title: "Unsupported aria-sort",
  },
  {
    html: '<div role="grid"><div role="row"><div role="gridcell" aria-colindex="0">x</div></div></div>',
    line: "Renumber every column in the row",
    rule: ariaRange,
    sheet: ['− aria-colindex="0"', '+ aria-colindex="1"'],
    title: "Index must start at 1",
  },
  {
    html: "<video></video>",
    line: "Started with no click or key press",
    made: { data: { seconds: 4, where: "video" }, tier: "review" },
    rule: autoplayAudio,
    sheet: ["+ <video controls>", "// or a pause button near the top"],
    title: "Plays sound with no way to stop it",
  },
  {
    html: '<a href="/contact">contact us</a>',
    line: "It sat elsewhere on /app",
    made: {
      data: { element: "a", from: "/app", name: "contact us", to: "/" },
      tier: "review",
    },
    rule: consistentHelp,
    sheet: ["// keep it in the same place"],
    title: "Help moved since the previous page",
  },
  {
    html: '<a href="#x" style="cursor: default">Docs</a>',
    line: "Now reads as something to click",
    rule: cursorLink,
    sheet: ["− cursor: default;", "+ cursor: pointer;"],
    title: "No pointer cursor",
  },
  {
    html: '<h1 aria-labelledby="h-name"></h1><span id="h-name"></span>',
    line: "Its label points at empty text",
    rule: emptyHeading,
    sheet: ['aria-labelledby="h-name"', "// point it at text or remove h1"],
    title: "Empty heading",
  },
  {
    html: '<h2><span style="visibility:hidden">Pricing</span></h2>',
    line: "Its text is hidden for now",
    rule: emptyHeading,
    sheet: ["// check that the text shows up"],
    title: "Empty heading",
  },
  {
    html: "<button>faint</button>",
    line: "Ring contrast is 1.36:1, needs 3:1",
    made: {
      data: {
        area: 344,
        color: "#ddd",
        element: "button",
        ratio: 1.36,
        required: 344,
        style: "solid",
        width: 2,
      },
      tier: "certain",
    },
    rule: focusAppearance,
    sheet: [
      "− outline: 2px solid #ddd;",
      "+ outline: 2px solid currentColor;",
      "+ outline-offset: 2px;",
    ],
    title: "Focus indicator is too small or faint",
  },
  {
    html: '<button aria-label="close"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h12v12H2z" fill="#000000"/></svg></button>',
    line: "High contrast can't recolor a fixed fill",
    rule: forcedIcon,
    sheet: ['− fill="#000000"', '+ fill="currentColor"'],
    skip: !CSS.supports("forced-color-adjust", "none"),
    title: "Icon disappears in high contrast mode",
  },
  {
    html: '<iframe title="map" tabindex="-1" srcdoc="<a href=#>Go</a>"></iframe>',
    line: "It holds a link that Tab skips",
    rule: iframeTabindex,
    sheet: ["tabIndex={-1}"],
    title: "Tab can't reach the frame content",
  },
  {
    html: '<iframe title="filters" tabindex="-1" srcdoc="<select><option>All</option></select>"></iframe>',
    line: "It holds a field that Tab skips",
    rule: iframeTabindex,
    sheet: ["tabIndex={-1}"],
    title: "Tab can't reach the frame content",
  },
  {
    html: '<iframe title="newsletter" tabindex="-1" srcdoc="<input aria-label=email>"></iframe>',
    line: "It holds a field that Tab skips",
    rule: iframeTabindex,
    sheet: ["tabIndex={-1}"],
    title: "Tab can't reach the frame content",
  },
  {
    html: '<div aria-hidden="true"><video id="a" controls></video></div>',
    line: "Browsers differ on this tab stop",
    rule: hiddenFocus,
    sheet: ["// check it with Tab"],
    title: "Focusable but aria-hidden",
  },
  {
    at: "[data-card]",
    html: '<button data-card aria-lable="Close"><svg width="16" height="16" aria-hidden="true"></svg></button>',
    line: "Browsers skip it, so no name",
    rule: ariaAttr,
    sheet: ['− aria-lable="Close"', '+ aria-label="Close"'],
    title: "Unknown attribute aria-lable",
  },
  {
    html: '<div role="button" tabindex="0">Save</div>',
    line: "A real button handles both keys",
    made: {
      data: { element: "div", keys: "Enter and Space", role: "button" },
      tier: "review",
    },
    rule: keyActivation,
    sheet: [
      '− <div role="button">…</div>',
      '+ <button type="button">…</button>',
      "// or run the click on keydown too",
    ],
    title: "Click works, Enter and Space don't",
  },
  {
    html: '<table role="presentation"><tr><th>a</th><th>b</th></tr><tr><td>1</td><td>2</td></tr></table>',
    line: "Screen readers never hear them",
    rule: layoutTable,
    sheet: ['role="presentation"', "// if it's layout, use css, not th"],
    title: "Layout table has 2 header cells",
  },
  {
    html: "",
    issue: refreshIssue,
    line: "Redirected at once instead",
    rule: metaRefresh,
    sheet: [
      "− content=\"30; URL='index.html'\"",
      "+ content=\"0; URL='index.html'\"",
      "// or redirect on the server",
    ],
    title: "Redirects after 30 s without asking",
  },
  {
    at: "#c-email",
    html: '<input id="c-email">',
    line: "Linked so it's read on focus",
    made: {
      data: { element: "input#c-email", kind: "unlinked", text: "required" },
      tier: "review",
    },
    rule: errorIdentification,
    sheet: [
      '+ aria-invalid="true"',
      '+ aria-describedby="c-email-error"',
      '+ <p id="c-email-error">…</p>',
    ],
    title: "Error message isn't tied to its field",
  },
  {
    at: "#b-email",
    html: '<input id="b-email">',
    line: "Added text that names the error",
    made: {
      data: { element: "input#b-email", kind: "icon", text: "" },
      tier: "review",
    },
    rule: errorIdentification,
    sheet: [
      '+ aria-describedby="b-email-error"',
      '+ <p id="b-email-error">…</p>',
      "// or give the icon a text name",
    ],
    title: "Only an icon marks the error",
  },
  {
    at: "input",
    html: "<input>",
    line: "Added text that says what is wrong",
    made: {
      data: { element: "input", kind: "color", text: "" },
      tier: "review",
    },
    rule: errorIdentification,
    sheet: [
      '+ aria-describedby="field-error"',
      '+ <p id="field-error">…</p>',
      "// keep the color, add the words",
    ],
    title: "Only a color marks the error",
  },
  {
    html: '<input type="search" placeholder="Search">',
    line: "Gone once people start typing",
    rule: placeholderLabel,
    sheet: ["+ <label>", "+   Search", "+   <input …>", "+ </label>"],
    title: "Placeholder is the only label",
  },
  {
    html: '<input type="search" id="search-main" placeholder="Search">',
    line: "Gone once people start typing",
    rule: placeholderLabel,
    sheet: ['+ <label for="search-main">', "+   Search", "+ </label>"],
    title: "Placeholder is the only label",
  },
  {
    html: '<input type="text" role="banner" aria-label="q">',
    line: "Text inputs take field roles only",
    rule: roleAllowed,
    sheet: [
      'role="banner"',
      "// or combobox, searchbox,",
      "//   spinbutton, textbox",
    ],
    title: "Role banner not allowed",
  },
  {
    html: '<a href="#main">Skip to content</a>',
    line: "None found 2 s after load",
    made: {
      data: { fragment: "main", text: "Skip to content", where: "a" },
      tier: "review",
    },
    rule: skipLink,
    sheet: ['+ <main id="main">', "// or point it at an existing id"],
    title: "Points to an id that isn't on the page",
  },
  {
    html: '<table><tr><td><span id="headerProject">Project</span></td></tr><tr><td headers="headerProject">15%</td></tr></table>',
    line: "The id sits on a span, not a cell",
    rule: tdHeaders,
    sheet: ['− <td><span id="headerProject">', '+ <th id="headerProject">'],
    title: "Headers ids match no header cell",
  },
  {
    html: '<section tabindex="-1" style="height: 40px; overflow: auto"><p style="height: 200px">Long text</p></section>',
    line: "Nothing inside it can take focus",
    rule: unreachableScroller,
    sheet: [
      "− tabIndex={-1}",
      '+ tabIndex={0} role="region"',
      '+ aria-label="…"',
      "// or put a link or button inside",
    ],
    title: "Keyboard can't scroll this area",
  },
  {
    at: "[data-card]",
    html: '<span id="label">Find</span><div data-card role="searchbox" aria-labelled="label"></div>',
    line: "Browsers skip it, so no name",
    rule: ariaAttr,
    sheet: ['− aria-labelled="label"', '+ aria-labelledby="label"'],
    title: "Unknown attribute aria-labelled",
  },
  {
    at: "[data-card]",
    html: '<div data-card role="scrollbar" aria-valuenow="0" aria-controls="content-1 content-2"></div>',
    line: "Neither id is on the page now",
    rule: ariaRef,
    sheet: ["content-1 content-2", "// fine if both render later"],
    title: "Missing id in aria-controls",
  },
  {
    at: "[data-card]",
    html: "<video data-card autoplay loop></video>",
    line: "Blocked autoplay hides it in tests",
    rule: autoplayLoop,
    sheet: ["+ muted", "// or show controls"],
    title: "Autoplays in a loop with sound",
  },
  {
    at: "[data-card]",
    html: '<div data-card aria-dropeffect="copy">Foo</div>',
    line: "Screen readers may drop it",
    rule: deprecatedAria,
    sheet: ['aria-dropeffect="copy"', "// explain the drag in text"],
    title: "Deprecated aria-dropeffect",
  },
  {
    at: "[data-card]",
    html: '<div data-card aria-grabbed="true" aria-dropeffect="copy">Foo</div>',
    line: "Screen readers may drop both",
    rule: deprecatedAria,
    sheet: [
      'aria-grabbed="true"',
      'aria-dropeffect="copy"',
      "// announce drag and drop instead",
    ],
    title: "2 deprecated aria attributes",
  },
  {
    at: "[data-card]",
    html: '<ul><li data-card role="doc-biblioentry">Book</li></ul>',
    line: "Screen readers may drop the role",
    rule: deprecatedAria,
    sheet: [
      '− role="doc-biblioentry"',
      '+ role="listitem"',
      "// or remove it on an li",
    ],
    title: 'Deprecated role "doc-biblioentry"',
  },
  {
    at: "[data-card]",
    html: '<aside data-card aria-roledescription="">Side</aside>',
    line: "Browsers say complementary instead",
    rule: emptyRoledescription,
    sheet: ['aria-roledescription=""', "// or give it a short role name"],
    title: "Empty aria-roledescription",
  },
  {
    at: "[data-card]",
    html: '<div data-card role="dialog" aria-modal="true"></div>',
    line: "Landed on button#page behind it",
    made: {
      data: { dialog: "div", target: "button#page" },
      tier: "certain",
    },
    rule: focusEscape,
    sheet: ["+ dialog.showModal()", "// or wrap Tab back to the first"],
    title: "Tab moves focus out of the open dialog",
  },
  {
    at: "[data-card]",
    html: "<fieldset data-card><legend>Size</legend><legend>Color</legend></fieldset>",
    line: "Only the first one names the group",
    rule: formGroup,
    sheet: [
      "− <legend>…</legend>",
      "+ <p>…</p>",
      "// for each legend after the first",
    ],
    title: "2 legends in one fieldset",
  },
  {
    at: "[data-card]",
    html: '<fieldset data-card><label><input type="radio" name="s">S</label><label><input type="radio" name="s">M</label></fieldset>',
    line: "No question is read before them",
    rule: formGroup,
    sheet: ["+ <legend>…</legend>", "// fine if a heading above asks it"],
    title: "Option group has no legend",
  },
  {
    at: "[data-card]",
    html: '<label><input data-card type="checkbox" name="fruit" value="a">A</label><label><input type="checkbox" name="fruit" value="b">B</label><label><input type="checkbox" name="fruit" value="c">C</label>',
    line: "Each is read with no question",
    rule: formGroup,
    sheet: [
      "+ <fieldset>",
      "+   <legend>…</legend>",
      "+   …",
      "+ </fieldset>",
      "// fine if each label stands alone",
    ],
    title: "3 checkboxes with no fieldset",
  },
  {
    at: "[data-card]",
    html: '<img data-card src="/hero.jpg" width="20" height="20">',
    line: "May be read out as its file name",
    rule: imageAlt,
    sheet: ['+ alt="…"', '// or alt="" if decorative'],
    title: "No accessible name",
  },
  {
    at: "[data-card]",
    html: '<svg data-card role="img" width="20" height="20"></svg>',
    line: "Read as just “image”",
    rule: imageAlt,
    sheet: ['+ aria-label="…"', "// or aria-hidden if decorative"],
    title: "No accessible name",
  },
  {
    at: "[data-card]",
    html: '<input data-card type="image" value="Go" src="/go.png" width="20" height="20">',
    line: "Some browsers use its value as name",
    rule: imageAlt,
    sheet: ['+ alt="…"'],
    title: "No accessible name",
  },
  {
    at: "[data-card]",
    html: '<div data-card id="trap"></div>',
    line: "Circled its 2 stops and stayed",
    made: {
      data: { count: 2, presses: 4, where: "div#trap" },
      tier: "review",
    },
    rule: keyboardTrap,
    sheet: ["// fine if a documented key exits"],
    title: "Tab can't move focus out of here",
  },
  {
    at: "[data-card]",
    html: '<p style="color:#000">Read the <a data-card href="#x" style="color:#555;text-decoration:none">Link text</a> for more.</p>',
    line: "Underlined, the usual link cue",
    rule: linkInText,
    sheet: [
      "+ text-decoration-line: underline;",
      "// or another cue besides color",
    ],
    title: "Link marked by color alone, 2.81:1",
  },
  {
    at: "[data-card]",
    html: `${PING}<span data-card class="animate-ping">ping</span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: ["+ motion-reduce:animate-none"],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: `${PING}<span data-card class="animate-ping" style="opacity:0">ping</span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: ["+ motion-reduce:animate-none", "+ motion-reduce:opacity-100"],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: `${PING}<style>.dim{opacity:0}</style><span data-card class="pinging dim">ping</span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: [
      "+ @media (prefers-reduced-motion) {",
      "+   animation: none;",
      "+   opacity: 1;",
      "+ }",
    ],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: `${PING}<style>.dim{opacity:0}</style><span data-card class="pinging dim" style="display:block;width:20px;height:20px"></span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: [
      "+ @media (prefers-reduced-motion) {",
      "+   animation: none;",
      "+ }",
    ],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: `${PING}<style>.dim{opacity:0}.dim.in{opacity:1}</style><span data-card class="pinging dim in">ping</span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: [
      "+ @media (prefers-reduced-motion) {",
      "+   animation: none;",
      "+ }",
    ],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: `${PING}<span data-card class="pinging">ping</span>`,
    line: "Stopped when the system asks",
    rule: motionReduced,
    sheet: [
      "+ @media (prefers-reduced-motion) {",
      "+   animation: none;",
      "+ }",
    ],
    title: "Keeps moving with reduced motion on",
  },
  {
    at: "[data-card]",
    html: "<button data-card>down</button>",
    line: "Moved to click, fires on release",
    made: {
      data: { element: "button", kind: "page" },
      tier: "certain",
    },
    rule: pointerCancel,
    setup: () => {
      Object.assign(document.querySelector("[data-card]") ?? {}, {
        __reactProps$test: { onPointerDown: () => null },
      });
    },
    sheet: ["− onPointerDown", "+ onClick"],
    title: "Pressing down loads another page",
  },
  {
    at: "[data-card]",
    html: "<button data-card>down</button>",
    line: "Moved to click, fires on release",
    made: {
      data: { element: "button", kind: "page" },
      tier: "certain",
    },
    rule: pointerCancel,
    setup: () => {
      Object.assign(document.querySelector("[data-card]") ?? {}, {
        __reactProps$test: { onMouseDown: () => null },
      });
    },
    sheet: ["− onMouseDown", "+ onClick"],
    title: "Pressing down loads another page",
  },
  {
    at: "[data-card]",
    html: '<button data-card onpointerdown="void 0">down</button>',
    line: "Moved to click, fires on release",
    made: {
      data: { element: "button", kind: "page" },
      tier: "certain",
    },
    rule: pointerCancel,
    sheet: ["− onpointerdown", "+ onclick"],
    title: "Pressing down loads another page",
  },
  {
    at: "[data-card]",
    html: "<h1 data-card>install</h1>",
    line: "Announced first on every route",
    made: {
      data: {
        from: "/",
        heading: "install",
        title: "home | acme",
        to: "/install",
      },
      tier: "review",
    },
    rule: routeTitle,
    sheet: [
      "+ document.title = 'install | acme';",
      "// set it on every route change",
    ],
    title: "Title stays the same after navigation",
  },
  {
    at: "[data-card]",
    html: '<p data-card style="letter-spacing: normal !important">Some paragraph text</p>',
    line: "Unlocked so readers can set 0.12em",
    rule: textSpacing,
    sheet: [
      "− letter-spacing: normal !important;",
      "+ letter-spacing: normal;",
    ],
    title: "!important blocks user letter-spacing",
  },
  {
    at: "[data-card]",
    html: '<table><tr><td data-card scope="row">Ada</td><td>36</td></tr></table>',
    line: "Outdated HTML, browsers differ",
    rule: thScope,
    sheet: [
      '− <td scope="row">',
      '+ <th scope="row">',
      "// or drop scope if it holds data",
    ],
    title: "Scope on a data cell",
  },
  {
    at: "[data-card]",
    html: '<table><tr><th data-card scope="col1">Class</th></tr><tr><td>A</td></tr></table>',
    line: "Ignored, browsers guess the cells",
    rule: thScope,
    sheet: ['− scope="col1"', '+ scope="col"', "// or row, rowgroup, colgroup"],
    title: "Invalid scope value",
  },
  {
    at: "[data-card]",
    html: `<p data-card style="user-select: none; -webkit-user-select: none">${LONG}</p>`,
    line: "Turned back on for the text",
    rule: userSelect,
    sheet: [
      "− user-select: none;",
      "+ user-select: text;",
      "// keep none on the controls in it",
    ],
    title: "Text can't be selected or copied",
  },
  {
    at: "ol",
    html: '<ol role="tablist"><li role="listitem">One</li></ol>',
    line: "Screen readers skip or miscount it",
    rule: ariaChildren,
    sheet: ['+ role="tab"', "// on each li in the list"],
    title: "Can't contain a listitem",
  },
  {
    at: "[role=menu]",
    html: '<div role="menu"><testutils-element>Open</testutils-element></div>',
    line: "It may set its own role inside",
    rule: ariaChildren,
    sheet: ["<testutils-element>", "// fine if it acts as a menuitem"],
    title: "Can't contain <testutils-element>",
  },
  {
    at: "[role=row]",
    html: '<div role="table"><div role="row">Item 1</div></div>',
    line: "Screen readers may skip loose text",
    rule: ariaChildren,
    sheet: [
      '+ <div role="cell">Item 1</div>',
      "// inside the row, around the text",
    ],
    title: "Can't contain bare text",
  },
  {
    at: "[role=switch]",
    html: '<div role="switch" tabindex="0">Wi-Fi</div>',
    line: "Switch can't say if it's on",
    rule: ariaRequired,
    sheet: ['+ aria-checked="false"', "// keep it in sync with the state"],
    title: "Missing aria-checked",
  },
  {
    at: "body",
    html: "<p>page</p>",
    line: "For a dialog, hide the app root",
    rule: bodyHidden,
    setup: () => {
      document.body.setAttribute("aria-hidden", "true");
    },
    sheet: [
      '− aria-hidden="true"',
      "+ inert",
      "// on the app root, not on body",
    ],
    title: "Aria-hidden hides the whole page",
  },

  {
    at: "th",
    html: "<table><tr><th></th><th>Total</th></tr><tr><td>1</td><td>2</td></tr></table>",
    line: "Its cells are read with no label",
    rule: emptyTh,
    sheet: ["− <th></th>", "+ <th>…</th>", "// or <td></td> if it's no header"],
    title: "Empty header cell",
  },
  {
    at: "html",
    html: "<p>page</p>",
    line: "Left over from the project setup",
    rule: genericTitle,
    setup: () => {
      document.title = "Vite + React";
    },
    sheet: [
      "− <title>Vite + React</title>",
      "+ <title>…</title>",
      "// name the page, then the app",
    ],
    title: 'Default page title "Vite + React"',
  },
  {
    at: "label",
    html: '<label for="box">Name</label><div id="box"></div>',
    line: "A div takes no name from a label",
    rule: labelFor,
    sheet: [
      "// point for at a real field, or",
      '+ aria-labelledby="…"',
      "// on the div, with the label's id",
    ],
    title: "Label points at a <div>, not a field",
  },
  {
    at: "img",
    html: '<img usemap="#plan" alt="Plans" width="200" height="100" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><map name="plan"><area href="/" alt="Home" shape="rect" coords="0,0,50,50"><area href="/pricing" shape="rect" coords="50,0,100,50"><area href="/docs" alt="Docs" shape="rect" coords="100,0,150,50"><area href="/blog" alt="Blog" shape="rect" coords="150,0,200,50"></map>',
    line: "Area 2 of 4, leads to /pricing",
    rule: name,
    sheet: ['+ alt="…"'],
    title: "No accessible name",
  },
  {
    at: "button",
    html: "<button><svg width=16 height=16></svg></button>",
    line: "Read as just “button”",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "input",
    html: '<input id="email">',
    line: "Read as just “textbox”",
    rule: name,
    sheet: ['+ <label for="email">…</label>'],
    title: "No accessible name",
  },
  {
    at: "input",
    html: '<input type="search">',
    line: "Give it an id, then point a label at it",
    rule: name,
    sheet: ['+ <label for="id">…</label>'],
    title: "No accessible name",
  },
  {
    at: "iframe",
    html: '<iframe src="about:blank"></iframe>',
    line: "Screen readers list frames by title",
    rule: name,
    sheet: ['+ title="…"'],
    title: "No accessible name",
  },
  {
    at: "[role=dialog]",
    html: '<div role="dialog">Saved</div>',
    line: "Read as just “dialog”, often fine",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "[role=progressbar]",
    html: '<div role="progressbar" style="width: 40px; height: 4px"></div>',
    line: "Often described by nearby text",
    rule: name,
    sheet: ['+ aria-label="…"'],
    title: "No accessible name",
  },
  {
    at: "a",
    html: '<button>Menu</button><a href="/" tabindex="5">Home</a>',
    line: "Tab reaches it before the rest",
    rule: positiveTabindex,
    sheet: [
      "− tabIndex={5}",
      "+ tabIndex={0}",
      "// and move it where it belongs",
    ],
    title: 'Tabindex="5" reorders tabbing',
  },
  {
    at: "nav",
    html: `<nav class="pb-4" style="${BOTTOM}; background: white"><a href="/">home</a></nav>`,
    line: "Padded to clear the swipe bar",
    rule: safeArea,
    setup: () => {
      addHead("meta", {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      });

      addHead("style", { textContent: ".pb-4 { padding-bottom: 1rem }" });
    },
    sheet: [
      "+ env(safe-area-inset-bottom)",
      "// add it to pb-4, don't replace",
    ],
    title: "Sits under the home indicator on iPhone",
  },
  {
    at: "header",
    html: `<header style="${TOP}; background: white"><span>site</span></header>`,
    line: "Padded to clear the notch",
    rule: safeArea,
    setup: () => {
      addHead("meta", {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      });
    },
    sheet: ["+ env(safe-area-inset-top)", "// as padding-top"],
    title: "Sits under the status bar on iPhone",
  },
  {
    at: "input",
    html: '<label>Code <input autocomplete="one-time-code"></label>',
    line: "Turned off, a code isn't a word",
    rule: spellcheckCodes,
    sheet: ['+ spellcheck="false"'],
    title: "Spellcheck underlines codes as typos",
  },
  {
    at: "video",
    html: "<video autoplay></video>",
    line: "Silenced so browsers let it start",
    rule: videoAutoplayMuted,
    sheet: ["+ muted"],
    title: "Autoplay with sound never starts",
  },
  {
    at: "body",
    html: "",
    line: "“blog” moved since /app",
    made: {
      data: { from: "/app", link: "/blog", name: "blog", to: "/app/docs" },
      tier: "review",
    },
    rule: consistentNavigation,
    sheet: ["// share one nav component", "// fine if they're different menus"],
    title: "Navigation links changed order",
  },
  {
    at: "body",
    html: "",
    line: KEEP,
    made: { data: { selector: ".sr-only", why: "clipped" }, tier: "review" },
    rule: focusInvisible,
    sheet: [
      "+ .sr-only:focus-visible {",
      "+   position: static; clip: auto;",
      "+   width: auto; height: auto;",
      "+ }",
      SKIP,
    ],
    title: "Takes focus but is clipped to nothing",
  },
  {
    at: "body",
    html: "",
    line: KEEP,
    made: { data: { why: "empty" }, tier: "review" },
    rule: focusInvisible,
    sheet: ["// give it a size while focused", SKIP],
    title: "Takes focus but has no size",
  },
  {
    at: "body",
    html: "",
    line: KEEP,
    made: { data: { css: "left: -9999px;", why: "offscreen" }, tier: "review" },
    rule: focusInvisible,
    sheet: ["left: -9999px;", "// show it on screen while focused", SKIP],
    title: "Takes focus but sits outside the page",
  },
  {
    at: "body",
    html: "",
    line: KEEP,
    made: { data: { css: "opacity: 0;", why: "transparent" }, tier: "review" },
    rule: focusInvisible,
    sheet: ["opacity: 0;", "// show it while focused", SKIP],
    title: "Takes focus but is fully transparent",
  },
  {
    at: "body",
    html: "",
    line: "Reserved its space before load",
    made: { data: {}, tier: "improve" },
    rule: imgNoSize,
    sheet: ['+ width="…" height="…"', "// or aspect-ratio in CSS"],
    title: "No width and height, layout shifts",
  },
  {
    at: "body",
    html: "",
    line: "Went to /expired with no input",
    made: { data: { delay: 2, kind: "page", to: "/expired" }, tier: "review" },
    rule: timedRedirect,
    sheet: ["// fine if people can extend it"],
    title: "Moves to another page after 2 s",
  },
  {
    at: "input",
    html: '<input required aria-required="false">',
    line: "The field stays mandatory anyway",
    rule: ariaConflict,
    sheet: ['aria-required="false"'],
    title: "Aria-required clashes with required",
  },
  {
    at: "input",
    html: '<input type="checkbox" aria-checked="false">',
    line: "Browsers use the input's own state",
    rule: ariaConflict,
    sheet: ['aria-checked="false"'],
    title: "Aria-checked on a native checkbox",
  },
  {
    at: "body",
    html: `<nav>${LINKS}</nav><ul><li>${LINKS}</li></ul><p>text</p>`,
    line: "No landmark, skip link or heading",
    rule: bypass,
    sheet: [
      '+ <a href="#main">…</a>',
      '+ <main id="main">…</main>',
      "// make the skip link come first",
    ],
    title: "No way to skip the 10 links at the top",
  },
  {
    at: "div",
    html: '<div role="grid"><div role="row"><div role="gridcell">1</div></div></div>',
    line: "Announced as just “grid”",
    rule: containerName,
    sheet: ['+ aria-labelledby="…"', "// fine if text nearby names it"],
    title: "No accessible name",
  },

  {
    at: "th:last-child",
    html: "<table><tr><th>Name</th><th>Projects</th></tr><tr><td>Ann</td></tr></table>",
    line: "No cell below it or to its right",
    rule: headerData,
    sheet: [
      "− <th>Projects</th>",
      "+ <td>Projects</td>",
      "// or add the cells it heads",
    ],
    title: "No data cells under this header",
  },

  {
    at: "ol",
    html: "<ol><div>stray</div></ol>",
    line: "Left out of the item count",
    rule: list,
    sheet: ["− <div>…</div>", "+ <li>…</li>", "// or move it out of the list"],
    title: "Child <div> isn't <li>",
  },
  {
    at: "ol",
    html: "<ol><div>stray</div><li>fine</li></ol>",
    line: "Screen readers may leave it out of the count",
    rule: list,
    sheet: ["− <div>…</div>", "+ <li>…</li>", "// or move it out of the list"],
    title: "Child <div> isn't <li>",
  },
  {
    at: "ol",
    html: "<ol>Rex Mizrach</ol>",
    line: "Announced as a list with no items",
    rule: list,
    sheet: [
      "− <ol>…</ol>",
      "+ <ol><li>…</li></ol>",
      "// or use a <p> or <div>",
    ],
    title: "Text isn't inside an <li>",
  },
  {
    at: "li",
    html: "<div><li>an orphan list item</li></div>",
    line: "Turned its wrapper into the list",
    rule: list,
    sheet: ["− <div><li>…</li></div>", "+ <ul><li>…</li></ul>"],
    title: "Not inside a <ul> or <ol>",
  },
  {
    at: "li",
    html: '<div role="list"><div role="none"><li>item 1</li></div></div>',
    line: "Browsers may drop it from the list",
    rule: list,
    sheet: [
      '− <div role="none">',
      "+ <ul><li>…</li></ul>",
      "// check it with a screen reader",
    ],
    title: "Extra wrapper between it and the list",
  },
  {
    at: "ul",
    html: '<ul><div role="none"><li>item 1</li></div></ul>',
    line: "Browsers may drop them from the list",
    rule: list,
    sheet: [
      '− <div role="none">',
      "+ <ul><li>…</li></ul>",
      "// check it with a screen reader",
    ],
    title: "Extra wrapper between it and its items",
  },
  {
    at: "li",
    html: '<ul role="tablist"><li role="tab"><a href="#x">Tab</a></li></ul>',
    line: "A tab reads its content as text",
    rule: nested,
    sheet: [
      '− <li role="tab"><a>…</a></li>',
      '+ <li role="tab">…</li>',
      "+ <a>…</a>",
    ],
    title: "Nested interactive <a>",
  },
  {
    at: "button",
    html: '<button><testutils-element tabindex="0">x</testutils-element></button>',
    line: "Its tabindex makes it a control",
    rule: nested,
    sheet: ["tabIndex={0}", "// or move it next to the button"],
    title: "Nested interactive <testutils-element>",
  },
  {
    at: "iframe",
    html: '<iframe title="List of Contributors" srcdoc="<p>one</p>"></iframe><iframe title="List of Contributors" srcdoc="<p>two</p>"></iframe>',
    line: "But they load different pages",
    rule: frameNames,
    sheet: [
      '− title="List of Contributors"',
      '+ title="…"',
      "// say what each one shows",
    ],
    title: "2 frames share this name",
  },
  {
    at: "html",
    html: "",
    line: "Read first when the page opens",
    rule: title,
    setup: () => {
      document.title = "";
    },
    sheet: ["+ <title>…</title>", "// name what the page is about"],
    title: "No page title",
  },
  {
    at: "video",
    html: "<video controls></video>",
    line: "No text track, may be burned in",
    rule: videoCaptions,
    sheet: [
      '+ <track kind="captions"',
      '+   src="captions.vtt"',
      '+   srclang="en" label="English">',
      "// skip if no one speaks",
    ],
    title: "Captions may be missing",
  },
  {
    html: '<button aria-expanded="false">open</button>',
    line: "What it controls is now shown",
    made: {
      data: { element: "<button>", state: "aria-expanded", value: "false" },
      tier: "certain",
    },
    rule: ariaStateSync,
    sheet: [
      '− aria-expanded="false"',
      '+ aria-expanded="true"',
      "// set it in the open handler",
    ],
    title: 'Aria-expanded stuck at "false"',
  },
  {
    html: "<button>open</button>",
    line: "Opened from here, focus stayed put",
    made: {
      data: { element: "<button>", kind: "open", target: "page" },
      reason: "focus stayed behind the dialog when it opened",
      tier: "review",
    },
    rule: dialogFocus,
    sheet: ["+ dialog.showModal()", "// or focus its first control"],
    title: "Focus stays outside the opened dialog",
  },
  {
    html: '<button id="blur">open</button>',
    line: "It went to the page, not back here",
    made: {
      data: { element: "<button>", kind: "close", target: "page" },
      tier: "review",
    },
    rule: dialogFocus,
    sheet: ["// on close, focus this button"],
    title: "Focus is lost when the dialog closes",
  },
  {
    html: '<button id="drop">drop</button>',
    line: "Focus fell back to the page",
    made: { data: { element: "<button>" }, tier: "certain" },
    rule: focusLost,
    sheet: ["// find a blur() call on focus"],
    title: "Drops focus as soon as it gets it",
  },
  {
    html: '<a href="/pricing">pricing</a>',
    line: "Left to the browser, it opens a tab",
    made: { data: { key: "Cmd" }, tier: "improve" },
    rule: cmdClick,
    sheet: [
      "+ if (event.metaKey || event.ctrlKey)",
      "+   return;",
      "// before preventDefault()",
    ],
    title: "Cmd-click opens it here, not in a new tab",
  },
  {
    html: '<button id="save" disabled>save</button>',
    line: "The next key press goes to the page",
    made: {
      data: { element: "<button>" },
      reason: "focus fell back to the page after the element was disabled",
      tier: "review",
    },
    rule: focusLost,
    sheet: [
      "− disabled",
      '+ aria-disabled="true"',
      "// and ignore presses while it waits",
    ],
    title: "Disabled while focused, focus is lost",
  },
  {
    html: '<button id="gone">gone</button>',
    line: "Tab may start over from the top",
    made: {
      data: { element: "<button>" },
      reason: "focus fell back to the page after the element went away",
      tier: "review",
    },
    rule: focusLost,
    sheet: ["// move focus before removing it"],
    title: "Removed while focused, focus is lost",
  },
  {
    html: '<select id="filter"><option>a</option></select>',
    line: "Left the page right after a change",
    made: { data: { element: "<select>", kind: "page" }, tier: "review" },
    rule: inputNavigates,
    sheet: ["+ <button>Apply</button>", "// fine if text before it warns"],
    title: "Changing it loads another page",
  },
  {
    html: "<div>logos</div>",
    line: "It loops forever",
    made: {
      data: { name: "spin", seconds: "infinite", where: "<div>" },
      tier: "review",
    },
    rule: reducedMotion,
    sheet: [
      "+ @media (prefers-reduced-motion) {",
      "+   * { animation: none; }",
      "+ }",
      "// fine if the movement is small",
    ],
    title: "Animation ignores reduced motion",
  },
  {
    html: "<div>Saved</div>",
    line: "It showed outside any live region",
    made: {
      data: { element: "<div>", kind: "toast", text: "Saved" },
      tier: "review",
    },
    rule: statusMessage,
    sheet: ['+ <div role="status"></div>', "// on load, then set its text"],
    title: "Screen readers miss this message",
  },
];

const VIEWPORT = 'meta[name="viewport"]';

const saved: Element[] = [];

const plant = (item: Case): void => {
  if (item.head !== undefined) {
    saved.push(...document.head.querySelectorAll(VIEWPORT));

    for (const el of saved) {
      el.remove();
    }

    const template = document.createElement("template");

    template.innerHTML = item.head;

    for (const el of template.content.children) {
      el.setAttribute(MARK, "");
    }

    document.head.append(template.content);
  }

  document.body.innerHTML = item.html;
  item.setup?.();
};

describe("card copy", () => {
  const root = document.documentElement;
  const pageTitle = document.title;
  const pageLang = root.getAttribute("lang");
  const { innerHeight, innerWidth } = window;
  let resized = false;

  afterEach(async () => {
    stopAudit();
    document.title = pageTitle;
    document.body.replaceChildren();
    document.body.removeAttribute("aria-hidden");
    root.style.removeProperty("background-color");
    root.removeAttribute("xml:lang");

    if (pageLang === null) {
      root.removeAttribute("lang");
    } else {
      root.setAttribute("lang", pageLang);
    }

    for (const el of document.head.querySelectorAll(`[${MARK}]`)) {
      el.remove();
    }

    document.head.append(...saved.splice(0));

    if (resized) {
      resized = false;
      await page.viewport(innerWidth, innerHeight);
    }
  });

  it.each(CASES.filter((item) => item.skip !== true))(
    "$rule.meta.id: $title",
    async (item) => {
      if (item.width !== undefined) {
        resized = true;
        await page.viewport(item.width, PHONE.height);
      }

      plant(item);

      const issue = await issueOf(item);

      expect(issue && shownOf(issue, item.rule)).toStrictEqual({
        line: item.line,
        sheet: item.sheet,
        title: item.title,
      });
    }
  );
});
