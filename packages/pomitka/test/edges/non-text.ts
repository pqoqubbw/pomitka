import type { EdgeCase } from "../edges";

const SR_ONLY = [
  "position:absolute",
  "width:1px",
  "height:1px",
  "padding:0",
  "margin:-1px",
  "overflow:hidden",
  "clip:rect(0,0,0,0)",
  "white-space:nowrap",
  "border:0",
].join(";");

const BOX = [
  "display:inline-block",
  "width:16px",
  "height:16px",
  "padding:0",
  "margin:0;",
].join(";");

const page = (inner: string, bg = "#fff"): string =>
  `<section style="background:${bg};padding:24px;font:16px/24px sans-serif">${inner}</section>`;

type Mentha = {
  track: string;
  trackShadow: string;
  thumb: string;
  thumbShadow: string;
};

const MENTHA_DARK: Mentha = {
  thumb: "rgb(252, 252, 252)",
  thumbShadow:
    "rgba(0, 0, 0, 0.4) 0 1px 2px 0.5px, rgba(0, 0, 0, 0.16) 0 0 0 1px, rgba(255, 255, 255, 0.16) 0 0 0 1px inset",
  track: "rgb(17, 17, 17)",
  trackShadow:
    "rgba(255, 255, 255, 0.16) 0 0 0 1px, rgba(0, 0, 0, 0.4) 0 1px 2px 0.5px",
};

const MENTHA_LIGHT: Mentha = {
  thumb: "rgb(252, 252, 252)",
  thumbShadow:
    "rgba(0, 0, 0, 0.12) 0 1px 2px -0.5px, rgba(0, 0, 0, 0.16) 0 0 0 1px, rgba(255, 255, 255, 0.8) 0 0 0 1px inset",
  track: "rgb(240, 240, 240)",
  trackShadow:
    "rgba(0, 0, 0, 0.16) 0 0 0 1px, rgba(0, 0, 0, 0.12) 0 1px 2px -0.5px",
};

const mentha = ({ track, trackShadow, thumb, thumbShadow }: Mentha): string =>
  `<label style="display:flex;align-items:center;gap:16px">Multiple<span role="switch" id="t" tabindex="0" aria-checked="false" style="display:inline-flex;align-items:flex-start;width:28px;height:20px;background:transparent"><span style="display:flex;align-items:flex-start;width:28px;height:15px;margin-top:2.5px;padding:1px;box-sizing:border-box;border-radius:3px;background:${track};box-shadow:${trackShadow}"><span style="display:block;width:12px;height:100%;border-radius:2px;background:${thumb};box-shadow:${thumbShadow}"></span></span></span></label>`;

const MARK =
  "display:block;width:18px;height:18px;margin:12px;padding:0;border:0;";

const svgLink = (shape: string): string =>
  `<a href="/green" id="t" aria-label="Green" style="display:inline-block;padding:2px"><svg viewBox="0 0 1 1" aria-hidden="true" style="display:block;width:20px;height:20px">${shape}</svg></a>`;

const swatches = (
  fills: readonly string[],
  frame: string,
  checked = -1,
  rim = ""
): string =>
  page(
    `<fieldset style="display:flex;border:0">${fills
      .map(
        (fill, at) =>
          `<label style="position:relative;display:block;width:24px;height:24px;box-sizing:border-box;padding:2px;margin:12px;${at === 0 ? frame : ""}"><input type="radio"${at === 0 ? ' id="t"' : ""} name="color" aria-label="Color ${at}"${at === checked ? " checked" : ""} style="appearance:none;position:absolute;width:1px;height:1px;margin:-1px;opacity:0"><span style="display:block;width:18px;height:18px;background:${fill};${rim}"></span></label>`
      )
      .join("")}</fieldset>`
  );

const box = (style: string, attrs = 'role="checkbox" aria-checked="false"') =>
  page(
    `<button type="button" id="t" ${attrs} aria-label="Accept" style="${BOX}${style}"></button>`
  );

const drawnBox = (
  before: string,
  { after = "", around = "", beside = "", fill = "#161616" } = {}
): string =>
  page(
    `<style>.b{position:relative;display:block;width:20px;height:20px;background:${fill}}.b::before{content:"";position:absolute;inset:0;${before}}.b::after{${after}}</style><div style="position:relative;width:200px;padding:20px;background:#191919;${around}"><label style="display:flex"><span style="position:relative"><input type="checkbox" id="t" aria-label="Pack" style="${SR_ONLY}"><span class="b"><i style="position:absolute;inset:4px;opacity:0;background:#fff"></i></span></span></label>${beside}</div>`,
    "#191919"
  );

const connector = (line: string): string =>
  `<svg aria-hidden="true" fill="none" stroke="#444" stroke-width="1.5" width="160" height="80" style="position:absolute;left:20px;top:20px"><path d="${line}"/></svg>`;

const PATH = '<path d="M4 4h16v16H4z"/>';

const LETTERS =
  '<path d="M0 0h8v32H0zM15 0h8v32h-8zM30 0h8v32h-8zM45 0h8v32h-8zM60 0h8v32h-8z"/>';

const wide = (body: string, width = 68): string =>
  `<svg width="${width}" height="32" viewBox="0 0 68 32" preserveAspectRatio="none" fill="currentColor">${body}</svg>`;

const STROKE =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

const SOLID = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${PATH}</svg>`;

const PHOTO = `<img alt="" src="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="#123"/></svg>')}">`;

const playOn = (id: string, look: string, before = ""): string =>
  `<div class="shot">${PHOTO}${before}<div role="button" tabindex="0" id="${id}" aria-label="Play" ${look}><svg style="display:block" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M4 2l18 10L4 22z"/></svg></div></div>`;

const spotOn = (id: string, look: string): string =>
  `<div style="background:#fff">${PHOTO}<a href="/go" id="${id}" aria-label="Open" class="spot"><i style="${look}"></i></a></div>`;

const BLACK_CROSS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M4 4L20 20M20 4L4 20' stroke='black' stroke-width='3'/%3E%3C/svg%3E")`;

const SEATS = [
  [
    "position:relative",
    "position:absolute;left:100%;top:8px;translate:-100% 0",
  ],
  [
    "position:relative",
    "position:absolute;left:100%;top:8px;margin-left:-32px",
  ],
  [
    "position:relative;width:24px;height:24px",
    "position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;line-height:30px;text-align:center",
  ],
  [
    "position:relative;width:80px;height:80px;transform:scale(.5)",
    "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)",
  ],
  [
    "position:relative;width:80px;height:80px;transform:scale(.4)",
    "position:absolute;right:4px;top:28px",
  ],
  ["transform:translateZ(0)", "position:absolute;left:8px;top:8px"],
  ["will-change:transform", "position:absolute;left:8px;top:8px"],
  ["transform:translateZ(0)", "position:fixed;left:8px;top:8px"],
  ["", "left:60px;top:-50px"],
  ["position:relative", "position:absolute;inset:0;line-height:40px"],
  ["position:relative", "position:absolute"],
  ["", "position:absolute"],
  ["", "position:relative;left:4px"],
  ["text-indent:2px", ""],
  ["direction:rtl;position:relative", "position:absolute;right:8px;top:8px"],
] as const;

const HIDDEN_SEATS = [
  "transform:scale(0)",
  "scale:0",
  "width:0;overflow:hidden",
  "height:0;overflow:hidden",
] as const;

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

const iconButton = (style: string, icon = STROKE, extra = "") =>
  page(
    `<button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}${style}">${icon}${extra}</button>`
  );

const COPY =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 8h11v11H8z"/><path d="M5 16V5h11"/></svg>';

const STACKED =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5h14v14H5z"/><path d="M5 5h14v14H5z"/></svg>';

const SEE_THROUGH: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "review", "#c": "review" },
    html: '<style>.pick{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}.pick+label{display:flex;width:32px;height:32px;margin:8px}.wrap{display:flex;padding:4px}.dot{display:block;width:24px;height:24px;border-radius:50%;background:conic-gradient(#f9eed6 0deg,#f9eed6 100%)}.ring{box-shadow:inset 0 0 0 1px rgb(0 0 0/.58)}.pale{box-shadow:inset 0 0 0 1px rgb(0 0 0/.1)}.dim{opacity:.3}</style><input class="pick" type="checkbox" id="a" aria-label="Beige"><label for="a"><span class="wrap"><span class="dot ring"></span></span></label><input class="pick" type="checkbox" id="b" aria-label="Sand"><label for="b"><span class="wrap"><span class="dot pale"></span></span></label><input class="pick" type="checkbox" id="c" aria-label="Cream"><label for="c"><span class="wrap dim"><span class="dot ring"></span></span></label>',
    name: "color swatch inside a wrapper of a hidden checkbox (vistaprint.se)",
    why: "a dark ring two levels down shows the box, a pale or a faded one does not",
  },
  {
    expect: {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#d": "review",
      "#e": "review",
    },
    html: '<style>.pick{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}.pick+label{display:block;width:24px;height:24px;margin:8px}.in{display:block;position:relative;width:24px;height:24px}.in>*{position:absolute;inset:0}.tick{background:#111}</style><input class="pick" type="checkbox" id="a" aria-label="Option a"><label for="a"><span class="in"><span style="border:1px solid #ddd"></span><span class="tick" style="clip-path:inset(100% 0 0 0)"></span></span></label><input class="pick" type="checkbox" id="b" aria-label="Option b"><label for="b"><span class="in"><span class="tick"></span><span style="background:#f4f4f4"></span></span></label><input class="pick" type="checkbox" id="c" aria-label="Option c"><label for="c"><span class="in"><span class="tick" style="opacity:0.05"></span></span></label><input class="pick" type="checkbox" id="d" aria-label="Option d"><label for="d"><span class="in"><span class="tick" style="inset:0 18px 18px 0"></span></span></label><input class="pick" type="checkbox" id="e" aria-label="Option e"><label for="e"><span class="in" style="overflow:hidden"><span class="tick" style="inset:24px 0 -24px"></span></span></label>',
    name: "dark part inside a wrapper that is cut, covered, faded, tiny or slid out",
    why: "a part that does not show as it stands says nothing about the box",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton("background:#0a0a09;color:rgba(245,245,240,0.3)", COPY),
    name: "copy icon drawn in 30% white on near black",
    why: "the two outlines only cross at points, so nearly all of the icon is 2.4:1",
  },
  {
    expect: { "#t": "review" },
    html: iconButton("background:#0a0a09;color:rgba(245,245,240,0.3)", STACKED),
    name: "two translucent outlines drawn on top of each other",
    why: "the doubled stroke is brighter than one layer, so the color is not known",
  },
  {
    expect: { "#t": "none" },
    html: iconButton("background:#0a0a09;color:rgba(245,245,240,0.8)", COPY),
    name: "copy icon drawn in 80% white",
    why: "one layer already passes",
  },
];

const BOXES: readonly EdgeCase[] = [
  {
    expect: { "#t": "certain" },
    html: box("border:1px solid #ccc;background:#fff"),
    name: "custom checkbox with a #ccc border",
    why: "the border is the only edge, 1.61:1 < 3:1, Understanding 1.4.11 checkbox example",
  },
  {
    expect: { "#t": "certain" },
    html: box("border:2px dashed #ccc;background:#fff"),
    name: "custom checkbox with a #ccc border, dashed",
    why: "the border is the only edge, 1.61:1 < 3:1, Understanding 1.4.11 checkbox example",
  },
  {
    expect: { "#t": "certain" },
    html: box(
      "border:1px solid #ccc;background:#fff",
      'role="checkbox" aria-checked="false" tabindex="0" class="box--inactive"'
    ),
    name: "unchecked checkbox with an inactive class",
    why: "the class says it is off, not that it is disabled",
  },
  {
    expect: { "#t": "certain" },
    html: box(
      "border:1px solid #ccc;border-radius:50%;background:#fff",
      'role="radio" aria-checked="false" tabindex="-1" class="radio--inactive"'
    ),
    name: "unchecked radio with an inactive class and a roving tabindex",
    why: "the arrow keys reach it, so it works",
  },
  {
    expect: { "#t": "none" },
    html: box("border:1px solid #767676;background:#fff"),
    name: "checkbox border at 4.54:1",
    why: "the border reaches 3:1",
  },
  {
    expect: { "#t": "none" },
    html: box("border:1px solid #949494;background:#fff"),
    name: "checkbox border at 3.03:1",
    why: "just above 3:1",
  },
  {
    expect: { "#t": "review" },
    html: box("border:1px solid #969696;background:#fff"),
    name: "checkbox border at 2.96:1",
    why: "within rounding of 3:1, review only",
  },
  {
    expect: { "#t": "certain" },
    html: box(
      "border:1px solid #ddd;border-radius:50%;background:#fff",
      'role="radio" aria-checked="false"'
    ),
    name: "custom radio with a #ddd ring border",
    why: "1.36:1 border on white, nothing else draws it",
  },
  {
    expect: { "#t": "certain" },
    html: box("border:0;box-shadow:0 0 0 1px #ccc;background:transparent"),
    name: "checkbox drawn by a faint ring shadow",
    why: "a spread ring with no blur is an exact edge, 1.61:1",
  },
  {
    expect: { "#t": "none" },
    html: box("border:0;box-shadow:0 0 0 1px #18181b;background:transparent"),
    name: "radix checkbox with a dark ring",
    why: "the ring is 17:1",
  },
  {
    expect: { "#t": "certain" },
    html: box(
      "border:1px solid #ccc;background:#fff;box-shadow:0 0 0 2px oklch(72.3% 0.219 149.579 / 0)"
    ),
    name: "faint checkbox with a tailwind green-500/0 ring waiting for focus",
    why: "the ring has no alpha and paints nothing, so the 1.61:1 border decides even though green-500 is outside sRGB",
  },
  {
    expect: { "#t": "none" },
    html: box("border:1px solid #ccc;background:#333"),
    name: "faint border on a dark fill",
    why: "the fill itself contrasts 12.6:1 with the page",
  },
  {
    expect: { "#t": "certain" },
    html: box(
      "border:1px solid #e5e5e5;background:transparent;box-shadow:0 1px 2px 0 rgba(0,0,0,.05)"
    ),
    name: "shadcn checkbox with border-input and shadow-xs",
    why: "#e5e5e5 is 1.26:1 and a 5% shadow can never reach 3:1",
  },
  {
    expect: { "#t": "review" },
    html: box(
      "border:1px solid #ddd;background:#fff;box-shadow:0 2px 4px #000"
    ),
    name: "faint border with a strong soft shadow",
    why: "a blurred black shadow may outline the box, so a person decides",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ddd;background:linear-gradient(90deg,#fff,#eee) 0 0/200% 200%">${SOLID}</button>`
    ),
    name: "icon on a gradient larger than its button",
    why: "the icon stays below 3:1 over every tone of the gradient",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="background:linear-gradient(#fff,#eee);padding:8px"><button type="button" id="t" role="checkbox" aria-checked="false" aria-label="A" style="${BOX}border:1px solid #ddd;background:transparent"></button></div>`
    ),
    name: "checkbox on a gradient",
    why: "the border is 1.36:1 at the light end and 1.17:1 at the other, so it fails everywhere",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="background:rgba(0,0,0,.05);padding:8px"><button type="button" id="t" role="checkbox" aria-checked="false" aria-label="A" style="${BOX}border:1px solid #ccc;background:transparent"></button></div>`
    ),
    name: "checkbox on a translucent tint",
    why: "the tint composites to a solid grey, the border stays under 3:1",
  },
  {
    expect: { "#t": "none" },
    html: box(
      "border:1px solid #ccc;background:#fff",
      'role="checkbox" aria-checked="false" aria-disabled="true"'
    ),
    name: "aria-disabled checkbox",
    why: "inactive components are exempt",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<input type="checkbox" id="t" disabled style="appearance:none;width:16px;height:16px;border:1px solid #eee">'
    ),
    name: "disabled native checkbox with appearance none",
    why: "inactive components are exempt",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div aria-hidden="true"><button type="button" id="t" role="checkbox" aria-checked="false" style="${BOX}border:1px solid #eee"></button></div>`
    ),
    name: "aria-hidden checkbox",
    why: "hidden from everyone who could operate it",
  },
  {
    expect: { "#t": "none" },
    html: page('<input type="checkbox" id="t" aria-label="A">'),
    name: "browser default checkbox",
    why: "appearance determined by the user agent is exempt",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<input type="checkbox" id="t" aria-label="A" style="accent-color:#eee">'
    ),
    name: "native checkbox with only accent-color",
    why: "the browser still draws it",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<input type="checkbox" class="form-check-input" id="t" aria-label="A" style="appearance:none;width:1em;height:1em;margin:0;background-color:#fff;border:1px solid #dee2e6;border-radius:.25em">'
    ),
    name: "bootstrap 5.3 form-check-input",
    why: "#dee2e6 border is 1.30:1 and is the only edge",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<input type="checkbox" class="form-check-input" id="t" aria-label="A" checked style="appearance:none;width:1em;height:1em;margin:0;background-color:#0d6efd;border:1px solid #0d6efd;background-image:url(&quot;data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3e%3cpath fill='none' stroke='%23fff' stroke-width='3' d='m6 10 3 3 6-6'/%3e%3c/svg%3e&quot;)">`
    ),
    name: "bootstrap checked checkbox",
    why: "the blue fill is 4.5:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<input type="checkbox" id="t" aria-label="A" style="appearance:none;width:16px;height:16px;border:1px solid #6b7280;border-radius:4px;background:#fff;color:#2563eb">'
    ),
    name: "tailwind forms checkbox",
    why: "gray-500 border is 4.83:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<input type="radio" id="t" aria-label="A" checked style="appearance:none;width:16px;height:16px;border:1px solid transparent;border-radius:100%;background-color:#2563eb;background-image:url(&quot;data:image/svg+xml,%3csvg viewBox='0 0 16 16' xmlns='http://www.w3.org/2000/svg'%3e%3ccircle cx='8' cy='8' r='3' fill='%23fff'/%3e%3c/svg%3e&quot;)">`
    ),
    name: "tailwind forms checked radio",
    why: "the filled circle is 5.17:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<input type="radio" id="t" aria-label="A" style="appearance:none;width:16px;height:16px;margin:0;border:2px solid #e2e8f0;border-radius:50%">'
    ),
    name: "native radio with appearance none and a faint border",
    why: "#e2e8f0 is 1.23:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<input type="checkbox" id="t" aria-label="A" style="appearance:none;width:16px;height:16px;margin:0;border:0;background:transparent">'
    ),
    name: "appearance none with nothing drawn",
    why: "something else may draw it, review",
  },
  {
    expect: { "#t": "none" },
    html: box(
      "border:1px solid #171717;background:#171717;color:#fafafa",
      'role="checkbox" aria-checked="true" data-state="checked"'
    ).replace(
      "></button>",
      '><span data-state="checked" style="display:flex;pointer-events:none"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg></span></button>'
    ),
    name: "shadcn checked checkbox",
    why: "near-black fill, white check mark",
  },
  {
    expect: { "#t": "review" },
    html: box(
      "border:1px solid #2563eb;background:#2563eb;color:#93c5fd",
      'role="checkbox" aria-checked="true" data-state="checked"'
    ).replace(
      "></button>",
      '><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></button>'
    ),
    name: "faint check mark on a blue box",
    why: "the state indicator is 2.87:1 against the fill, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div role="radiogroup"><button type="button" role="radio" id="t" aria-checked="true" data-state="checked" aria-label="Default" style="${BOX}border-radius:50%;border:0;box-shadow:0 0 0 1px #18181b;background:transparent"><span data-state="checked" style="display:flex;align-items:center;justify-content:center"><span style="display:block;width:8px;height:8px;border-radius:50%;background:#18181b"></span></span></button></div>`
    ),
    name: "radix radio checked",
    why: "dark ring and dot",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<label style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" class="chakra-checkbox__input" id="t" style="${SR_ONLY}"><span class="chakra-checkbox__control" aria-hidden="true" style="display:inline-flex;width:16px;height:16px;border:2px solid #e2e8f0;border-radius:2px;box-sizing:border-box"></span><span>Remember me</span></label>`
    ),
    name: "chakra v2 checkbox control",
    why: "the styled sibling of a hidden input is the box, its gray.200 border is 1.23:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<label style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" id="t" checked style="${SR_ONLY}"><span aria-hidden="true" style="display:inline-flex;width:16px;height:16px;border:2px solid #3182ce;background:#3182ce;box-sizing:border-box"></span><span>Remember me</span></label>`
    ),
    name: "chakra checked checkbox",
    why: "blue fill 4.03:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<span style="position:relative;display:inline-flex;padding:9px;color:rgba(0,0,0,.6)"><input type="checkbox" id="t" aria-label="A" style="opacity:0;position:absolute;top:0;left:0;width:100%;height:100%;margin:0"><svg focusable="false" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg></span>'
    ),
    name: "mui checkbox",
    why: "the svg box is drawn at 60% black, 5.7:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<span style="position:relative;display:inline-flex;padding:9px;color:#ccc"><input type="checkbox" id="t" aria-label="A" style="opacity:0;position:absolute;top:0;left:0;width:100%;height:100%;margin:0"><svg focusable="false" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg></span>'
    ),
    name: "mui checkbox recolored to #ccc",
    why: "the svg is the only drawing, 1.61:1; the transparent input over it is part of the control",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<label style="display:flex;gap:8px"><input type="checkbox" id="t" style="position:absolute;opacity:0"><span>Remember me</span></label>'
    ),
    name: "hidden input next to a text label",
    why: "the sibling is text, the box is drawn elsewhere",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="radio" id="t" aria-checked="false" tabindex="0" style="display:block;width:240px;padding:16px;border:1px solid #eee">Pro plan, 20 dollars</div>'
    ),
    name: "radio card with text",
    why: "identified by its text; out of scope for the box check",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="radiogroup" aria-label="Color" style="display:flex;gap:8px"><button type="button" role="radio" id="t" aria-checked="false" aria-label="Lemon" style="width:48px;height:48px;padding:0;border:0;border-radius:8px;background:#fef9c3"></button><button type="button" role="radio" aria-checked="true" aria-label="Sky" style="width:48px;height:48px;padding:0;border:0;border-radius:8px;background:#0369a1"></button></div>'
    ),
    name: "large color swatch radio with a pale fill",
    why: "a 48 px swatch is bigger than a choice box, so it is not judged as one",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<table style="border-collapse:collapse"><tr><td style="padding:2px;border:1px solid #111"><button type="button" id="t" role="checkbox" aria-checked="false" aria-label="Row 1" style="display:block;width:18px;height:18px;padding:0;border:0;background:#ddd"></button></td></tr></table>`
    ),
    name: "drawn checkbox in a bordered table cell",
    why: "the lines of the table do not show that a checkbox is there",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button" id="t" aria-checked="false" name="rows" role="checkbox" aria-label="A" style="${MARK}background:#ddd"></button><button type="button" aria-checked="false" name="rows" role="checkbox" aria-label="B" style="${MARK}background:#ddd"></button><button type="button" aria-checked="mixed" name="rows" role="checkbox" aria-label="All" style="${MARK}background:#111"></button>`
    ),
    name: "drawn checkboxes beside a partly checked one with a dark fill",
    why: "the dark fill marks the state, it is not a color to pick",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button" id="t" class="mark" role="checkbox" aria-checked="false" aria-label="A" style="${MARK}background:#eee"></button><button type="button" class="mark" role="checkbox" aria-checked="false" aria-label="B" style="${MARK}background:#eee"></button><p>More</p><button type="button" class="mark" role="checkbox" aria-checked="false" aria-label="C" style="${MARK}background:#e4e4e4"></button>`
    ),
    name: "drawn checkboxes of one class in two pale fills",
    why: "two fills on one page are two styles, not a set of colors to pick",
  },
  {
    expect: { "#t": "review" },
    html: swatches(
      ["#c8c6b7", "#d8dbde", "#171717"],
      "border:1px solid #ea5b29"
    ),
    name: "orientelectric.com pale color swatch",
    why: "the fill is the color to pick, so 1.4.11 may not apply to it",
  },
  {
    expect: { "#t": "review" },
    html: swatches(
      ["#f9f0de", "#e3e3e3", "#444233"],
      "",
      -1,
      "border:1px solid #0000001a"
    ),
    name: "homycasa.pt pale color swatch with a faint rim",
    why: "the rim is a little darker than the fill, and the fill is still the color to pick",
  },
  {
    expect: { "#t": "certain" },
    html: swatches(
      ["#fff", "#f5f5f5", "#fff"],
      "",
      -1,
      "border:1px solid #ddd"
    ),
    name: "drawn radios in two near-white fills with a faint rim",
    why: "near-white fills are a style, not a set of colors to pick",
  },
  {
    expect: { "#t": "review" },
    html: page(svgLink('<rect width="1" height="1" fill="#7dce96"></rect>')),
    name: "eminza.de product color drawn as a filled svg",
    why: "the svg is one flat fill without a shape, so it is a color to pick",
  },
  {
    expect: { "#t": "review" },
    html: page(
      svgLink('<rect width="1" height="1" rx="0" ry="0" fill="#7dce96"></rect>')
    ),
    name: "color drawn as a filled svg with corners set to 0",
    why: "a radius of 0 leaves the rect without a shape",
  },
  ...[
    {
      name: "minus icon drawn as one rect",
      rect: '<rect y=".4" width="1" height=".2" fill="#7dce96"></rect>',
      why: "the rect fills only a part of the svg, so it has a shape",
    },
    {
      name: "square outline drawn as one rect",
      rect: '<rect x=".05" y=".05" width=".9" height=".9" fill="none" stroke="#7dce96" stroke-width=".1"></rect>',
      why: "an outline is a shape, there is no fill to pick",
    },
    {
      name: "dot drawn as one round rect",
      rect: '<rect width="1" height="1" rx=".5" fill="#7dce96"></rect>',
      why: "a dot is the usual look of a slider control",
    },
    {
      name: "dot drawn as one rect with only ry",
      rect: '<rect width="1" height="1" ry=".5" fill="#7dce96"></rect>',
      why: "a missing rx takes the value of ry",
    },
    {
      name: "square outline with a see-through fill",
      rect: '<rect width="1" height="1" fill="transparent" stroke="#7dce96" stroke-width=".2"></rect>',
      why: "a see-through fill shows no color to pick",
    },
    {
      name: "diamond drawn as one turned rect",
      rect: '<rect x=".15" y=".15" width=".7" height=".7" transform="rotate(45 .5 .5)" fill="#7dce96"></rect>',
      why: "the turn gives the rect a shape",
    },
  ].map(({ name, rect, why }): EdgeCase => ({
    expect: { "#t": "certain" },
    html: page(svgLink(rect)),
    name,
    why,
  })),
  {
    expect: { "#t": "certain" },
    html: swatches(["#ddd", "#ddd", "#ddd"], "border:1px solid #eee"),
    name: "drawn radios that all have the same pale fill",
    why: "equal fills are not colors to pick",
  },
  {
    expect: { "#t": "certain" },
    html: swatches(
      ["#ddd", "#ddd", "#171717"],
      "border-bottom:1px solid #171717",
      2
    ),
    name: "drawn radios where only the checked one has a dark fill",
    why: "a line under the radio is no frame, and the dark fill only marks the choice",
  },
  {
    expect: { "#t": "certain" },
    html: drawnBox("border:1px solid rgba(255,255,255,.12)", {
      after:
        'content:"";position:absolute;inset:1px;box-shadow:rgba(255,255,255,.06) 0 -1px 2px -.5px',
    }),
    name: "checkbox whose faint border is a pseudo-element",
    why: "untap.so: the pseudo-element lies inside the box, and its border is 1.4:1",
  },
  {
    expect: { "#t": "none" },
    html: drawnBox("border:1px solid rgba(255,255,255,.6)"),
    name: "checkbox whose clear border is a pseudo-element",
    why: "the border is above 3:1",
  },
  {
    expect: { "#t": "review" },
    html: drawnBox("inset:-4px;border:1px solid rgba(255,255,255,.12)"),
    name: "faint pseudo-element border drawn outside the checkbox",
    why: "it lies over whatever is around the box, which was not measured",
  },
  {
    expect: { "#t": "certain" },
    html: drawnBox("border:1px solid rgba(255,255,255,.12)", {
      around:
        "background:radial-gradient(circle at 0 0,rgba(245,245,245,.055),transparent 60%) #191919",
    }),
    name: "faint checkbox on a card with a soft glow",
    why: "untap.so: the border stays below 3:1 over every tone of the gradient",
  },
  {
    expect: { "#t": "review" },
    html: drawnBox("border:1px solid #777", {
      around: "background:linear-gradient(90deg,#000,#fff 40px)",
      fill: "transparent",
    }),
    name: "checkbox on a gradient that runs from black to white",
    why: "the border passes over one end and fails over the other",
  },
  {
    expect: { "#t": "certain" },
    html: drawnBox("border:1px solid rgba(255,255,255,.12)", {
      beside: connector("M10 26V60M10 32Q10 38 16 38H40"),
    }),
    name: "faint checkbox with a tree line below it",
    why: "untap.so: the stroke runs 6 px below the box and never touches it",
  },
  {
    expect: { "#t": "review" },
    html: drawnBox("border:1px solid rgba(255,255,255,.12)", {
      beside: connector("M10 10V60"),
    }),
    name: "faint checkbox under a line that crosses it",
    why: "the stroke paints over the box",
  },
];

const AFFECT_THUMB =
  "position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2)";

const affect = (thumb: string, extra = ""): string =>
  page(
    `<style>#t::before{content:"";position:absolute;inset:-8px}</style><article style="position:relative;width:240px;height:120px;background:#fafafa;box-shadow:inset 0 0 0 1px rgba(229,229,229,.6)"><button type="button" role="switch" id="t" aria-checked="false" aria-label="Dark mode" style="position:absolute;top:10px;right:10px;display:block;width:32px;height:18px;padding:0;border:0;border-radius:999px;background:rgba(0,0,0,.12)">${extra}<i style="${thumb}"></i></button></article>`,
    "#121213"
  );

const FLOWBITE_THUMB =
  'content:"";position:absolute;top:2px;left:2px;width:20px;height:20px;box-sizing:border-box;border:1px solid #d1d5db;border-radius:9999px;background:#fff';

const flowbite = (thumb: string): string =>
  page(
    `<style>#v::after{${thumb}}</style><label style="display:inline-flex;align-items:center;gap:12px"><input type="checkbox" id="t" style="${SR_ONLY}"><div id="v" style="position:relative;width:44px;height:24px;border-radius:9999px;background:#e5e7eb"></div><span>Toggle me</span></label>`
  );

const SWITCHES: readonly EdgeCase[] = [
  {
    expect: { "#t": "certain" },
    html: page(
      `<button id="t" role="switch" type="button" aria-checked="false" style="display:inline-flex;align-items:center;width:44px;height:24px;padding:2px;border:0;border-radius:999px;background:#e5e7eb"><span style="${SR_ONLY}">Enable notifications</span><span aria-hidden="true" style="display:block;width:20px;height:20px;border-radius:50%;background:#fff"></span></button>`
    ),
    name: "headless ui switch, off",
    why: "the gray-200 track is 1.23:1 on white and the white thumb 1.23:1 on the track, so neither shows where the switch is or which way it points",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button id="t" role="switch" type="button" aria-checked="true" style="display:inline-flex;align-items:center;width:44px;height:24px;padding:2px;border:0;border-radius:999px;background:#4f46e5"><span style="${SR_ONLY}">Enable notifications</span><span aria-hidden="true" style="display:block;width:20px;height:20px;border-radius:50%;background:#fff;transform:translateX(20px)"></span></button>`
    ),
    name: "headless ui switch, on",
    why: "indigo track 6.29:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<button type="button" role="switch" id="t" aria-checked="false" data-state="unchecked" aria-label="Airplane" style="display:inline-flex;align-items:center;width:32px;height:18px;padding:0;border:1px solid transparent;border-radius:999px;background:#e5e5e5;box-shadow:0 1px 2px 0 rgba(0,0,0,.05)"><span data-state="unchecked" style="display:block;width:16px;height:16px;border-radius:50%;background:#fff"></span></button>'
    ),
    name: "shadcn switch, off",
    why: "the input-token track is 1.26:1 on white and the white thumb 1.26:1 on it; the 5% shadow cannot reach 3:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<input type="checkbox" class="sr-only" id="t" style="${SR_ONLY}"><label for="t" style="display:inline-block;width:44px;height:24px;background:#e5e7eb;border-radius:999px"><span style="${SR_ONLY}">Toggle</span></label>`
    ),
    name: "tailwind peer switch on a hidden input",
    why: "switch-shaped sibling under 3:1, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<label style="display:inline-flex;gap:8px"><span style="${SR_ONLY}"><input type="checkbox" role="switch" id="t"></span><div style="width:30px;height:18px;background:#18181b;border-radius:999px"></div>Low power mode</label>`
    ),
    name: "react aria switch",
    why: "dark track",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<label style="display:inline-flex;gap:8px"><input type="checkbox" role="switch" id="t" checked style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)"><span aria-hidden="true" style="display:inline-block;width:34px;height:20px;background:#3182ce;border-radius:999px"></span><span>Email alerts</span></label>'
    ),
    name: "chakra switch, on",
    why: "4.03:1 track",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<span style="display:inline-flex;width:58px;height:38px;padding:12px;box-sizing:border-box;position:relative"><span style="position:absolute;top:0;left:0;padding:9px;display:inline-flex"><input type="checkbox" id="t" aria-label="Wifi" style="opacity:0;position:absolute;inset:0;width:100%;height:100%;margin:0"><span style="display:block;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0px 2px 1px -1px rgba(0,0,0,0.2),0px 1px 1px 0px rgba(0,0,0,0.14),0px 1px 3px 0px rgba(0,0,0,0.12)"></span></span><span style="display:block;width:100%;height:100%;border-radius:7px;background:#000;opacity:.38"></span></span>`
    ),
    name: "mui switch, off",
    why: "the white thumb draws nothing measurable on its own, review",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<input type="checkbox" role="switch" id="t" aria-label="A" style="appearance:none;width:2em;height:1em;margin:0;border:1px solid #dee2e6;border-radius:2em;background-color:#fff;background-image:url(&quot;data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 8 8'%3e%3ccircle r='3' fill='rgba%280, 0, 0, 0.25%29'/%3e%3c/svg%3e&quot;)">`
    ),
    name: "bootstrap form-switch",
    why: "switch with a faint border and an image thumb, review",
  },
  {
    expect: { "#t": "none" },
    html: page(mentha(MENTHA_DARK), "rgb(25, 25, 25)"),
    name: "mintlify.design base ui switch, off, dark",
    why: "the thumb inside the track is 18:1 against it",
  },
  {
    expect: { "#t": "certain" },
    html: page(mentha(MENTHA_LIGHT), "rgb(249, 249, 249)"),
    name: "mintlify.design base ui switch, off, light",
    why: "the thumb ring is 1.44:1 against the track and the track ring is faint on the page",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      mentha({ ...MENTHA_DARK, thumb: "rgb(40, 40, 40)" }),
      "rgb(25, 25, 25)"
    ),
    name: "base ui switch, off, dark, with a thumb near the track color",
    why: "neither the track nor the nested thumb reaches 3:1, and the thumb is no brighter against the page",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<span role="checkbox" id="t" aria-checked="false" aria-label="A" style="display:inline-flex;width:20px;height:20px"><span style="display:flex;width:20px;height:20px;padding:4px;box-sizing:border-box;background:rgb(17, 17, 17)"><span style="display:block;width:12px;height:12px;background:rgb(252, 252, 252)"></span></span></span>`,
      "rgb(25, 25, 25)"
    ),
    name: "checkbox with a faint box and a bright square nested inside",
    why: "the only child draws the whole box, and the square in it is 18:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<span role="switch" id="t" tabindex="0" aria-checked="false" aria-label="Wifi" style="display:inline-flex;width:28px;height:20px"><span style="position:relative;display:flex;width:28px;height:16px;padding:2px;box-sizing:border-box;overflow:hidden;border-radius:8px;background:rgb(240, 240, 240)"><span style="position:absolute;inset:0;background:rgb(37, 99, 235);transform:translateX(-100%)"></span><span style="position:relative;display:block;width:12px;height:12px;border-radius:6px;background:rgb(255, 255, 255)"></span></span></span>'
    ),
    name: "switch whose checked fill waits outside the track while off",
    why: "the blue fill is clipped away, so only the faint track and white thumb show, review",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<div dir="rtl"><span role="switch" id="t" tabindex="0" aria-checked="false" aria-label="Wifi" style="display:inline-flex;width:28px;height:20px"><span style="position:relative;display:flex;width:28px;height:16px;padding:2px;box-sizing:border-box;overflow:hidden;border-radius:8px;background:rgb(240, 240, 240)"><span style="position:absolute;inset:0;background:rgb(37, 99, 235);transform:translateX(100%)"></span><span style="position:relative;display:block;width:12px;height:12px;border-radius:6px;background:rgb(255, 255, 255)"></span></span></span></div>'
    ),
    name: "right-to-left switch whose checked fill waits outside the track while off",
    why: "the fill is parked past the right edge and clipped away, review",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<span role="switch" id="t" tabindex="0" aria-checked="false" aria-label="Wifi" style="display:inline-flex;width:28px;height:20px"><span style="display:flex;width:28px;height:16px;padding:2px;box-sizing:border-box;border-radius:8px;background:rgb(170, 170, 170)"><span style="display:block;width:12px;height:12px;border-radius:6px;background:rgb(137, 137, 137)"></span></span></span>'
    ),
    name: "switch with a gray thumb on a lighter gray track",
    why: "the thumb is 1.5:1 against its track; that it is 3.5:1 against the page does not show its position, review",
  },
  {
    expect: { "#t": "certain" },
    html: affect(AFFECT_THUMB),
    name: "affectui.com theme switch, off, on a light card",
    why: "the 12% black track is 1.31:1 on the card, the white thumb 1.37:1 on the track and 1.04:1 on the card, and its 20% shadow cannot reach 3:1",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB.replace("rgba(0,0,0,.2)", "rgba(0,0,0,.6)")),
    name: "light switch whose thumb casts a dark soft shadow",
    why: "a 60% shadow can outline the thumb; whether it does depends on its blur, review",
  },
  {
    expect: { "#t": "certain" },
    html: affect(
      AFFECT_THUMB.replace(
        "box-shadow:0 1px 2px rgba(0,0,0,.2)",
        "box-shadow:0 0 #0000,0 0 0 0 #000"
      )
    ),
    name: "light switch whose thumb has a zero-size tailwind ring",
    why: "a shadow with no offset, blur or spread hides behind the thumb and paints nothing",
  },
  ...[
    ["a crisp offset", "1px 0 0 #000"],
    ["a crisp drop", "0 1px 0 #000"],
    ["a blurred", "0 0 2px #000"],
    ["a hairline", "0 0 0 .5px #000"],
  ].map(([label, shadow]): EdgeCase => ({
    expect: { "#t": "review" },
    html: affect(
      AFFECT_THUMB.replace("0 1px 2px rgba(0,0,0,.2)", String(shadow))
    ),
    name: `light switch whose thumb casts ${label} black shadow`,
    why: "the shadow paints next to the thumb and may outline it, review",
  })),
  {
    expect: { "#t": "none" },
    html: affect(
      AFFECT_THUMB.replace(
        "0 1px 2px rgba(0,0,0,.2)",
        "0 0 0 1px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.25)"
      )
    ),
    name: "light switch whose thumb stacks three faint rings",
    why: "the three 25% rings add up to one 58% ring, 4:1 against the track",
  },
  {
    expect: { "#t": "review" },
    html: affect(
      AFFECT_THUMB.replace(
        "0 1px 2px rgba(0,0,0,.2)",
        "0 0 1px rgba(0,0,0,.3),0 0 1px rgba(0,0,0,.3),0 0 1px rgba(0,0,0,.3)"
      )
    ),
    name: "light switch whose thumb stacks three faint blurs",
    why: "together the blurs can draw a dark edge, review",
  },
  {
    expect: { "#t": "none" },
    html: affect(AFFECT_THUMB).replace(
      "</style>",
      '#t i::after{content:"";position:absolute;inset:4px;border-radius:50%;background:#111}</style>'
    ),
    name: "light switch whose thumb draws a dark dot with a pseudo-element",
    why: "the dot is 18.9:1 on the white thumb",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB).replace(
      "</style>",
      '#t i::before{content:"\\2713";position:absolute;inset:0;font:10px/14px sans-serif;text-align:center;color:#111}</style>'
    ),
    name: "light switch whose thumb draws a check glyph with a pseudo-element",
    why: "the glyph may show the state and is not read, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB).replace(
      '#t::before{content:"";',
      '#t::before{content:"\\25CF";color:#f4f4f4;font:6px/18px sans-serif;text-indent:22px;'
    ),
    name: "light switch whose track draws a dot glyph with a pseudo-element",
    why: "the glyph is not read, review",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<button type="button" role="switch" id="t" aria-checked="false" aria-label="Wifi" style="position:relative;display:block;width:32px;height:18px;padding:0;border:0;border-radius:999px;background:rgb(100, 100, 100)"><i style="position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:rgb(110, 110, 110);box-shadow:0 1px 2px rgba(0,0,0,.1),0 0 0 1px #b8b8b8"></i></button>',
      "rgb(150, 150, 150)"
    ),
    name: "gray switch whose thumb ring is just under 3:1 against the track",
    why: "the ring is 2.98:1, within rounding of the threshold, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(`${AFFECT_THUMB};filter:drop-shadow(0 0 1px #000)`),
    name: "light switch whose thumb has a drop-shadow filter",
    why: "the filter draws an edge the box colors do not show, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(`${AFFECT_THUMB};mix-blend-mode:difference`),
    name: "light switch whose thumb blends with the track",
    why: "the blend mode changes the thumb color, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(
      AFFECT_THUMB,
      '<span style="position:absolute;inset:0"><span style="position:absolute;top:6px;left:21px;width:2px;height:6px;background:#111"></span></span>'
    ),
    name: "light switch with a dark on-mark inside an unpainted wrapper",
    why: "the mark is not read, and it may show the state, review",
  },
  {
    expect: { "#t": "none" },
    html: affect(AFFECT_THUMB).replace(
      "</i>",
      '<b style="position:absolute;inset:4px;border-radius:50%;background:#111"></b></i>'
    ),
    name: "light switch whose thumb holds a dark dot",
    why: "the dot is 18.9:1 on the white thumb and shows where it sits",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB).replace(
      "</i>",
      '<b style="position:absolute;inset:2px;border-radius:50%;background:#f4f4f4"><b style="position:absolute;inset:3px;border-radius:50%;background:#111"></b></b></i>'
    ),
    name: "light switch whose thumb holds a dark dot inside a faint ring",
    why: "the dot sits deeper than the parts that are read, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB).replace(
      "</i>",
      '<svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true" style="position:absolute;inset:2px"><path d="M4 12l5 5L20 6" stroke="#111" stroke-width="3" fill="none"/></svg></i>'
    ),
    name: "light switch with a check icon in the thumb",
    why: "the icon may show the state, review",
  },
  {
    expect: { "#t": "review" },
    html: affect(AFFECT_THUMB).replace(
      "></i>",
      ' aria-hidden="true">&#xe5ca;</i>'
    ),
    name: "light switch with an icon-font glyph in the thumb",
    why: "the glyph may show the state, review",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<style>#t::after{content:"";position:absolute;inset:-12px -6px}</style><span role="switch" id="t" tabindex="0" aria-checked="false" aria-label="Airplane mode" style="position:relative;display:inline-flex;align-items:center;width:32px;height:18.4px;box-sizing:border-box;border:1px solid transparent;border-radius:9999px;background:rgb(229, 229, 229)"><span style="display:block;width:16px;height:16px;border-radius:9999px;background:#fff;box-shadow:0 0 #0000,0 0 #0000,0 0 #0000,0 0 0 0 #000,0 0 #0000"></span></span>'
    ),
    name: "shadcn base ui switch, off",
    why: "the input-token track is 1.26:1 on white, the white thumb 1.26:1 on it, and the zero-width ring paints nothing",
  },
  {
    expect: { "#t": "certain" },
    html: flowbite(FLOWBITE_THUMB),
    name: "flowbite toggle, off",
    why: "gray-200 track 1.24:1 on white, the pseudo-element thumb's gray-300 border 1.19:1 on the track",
  },
  {
    expect: { "#t": "certain" },
    html: flowbite(
      `${FLOWBITE_THUMB};background-image:linear-gradient(#fff,#9ca3af)`
    ),
    name: "tailwind toggle whose pseudo-element thumb has a pale gradient",
    why: "the darkest tone of the gradient is 2.05:1 on the track and 2.54:1 on the page",
  },
  {
    expect: { "#t": "review" },
    html: flowbite(
      `${FLOWBITE_THUMB};background-image:linear-gradient(#fff,#6b7280)`
    ),
    name: "tailwind toggle whose pseudo-element thumb has a gradient to a dark end",
    why: "the darker end is 4.83:1 on the page and may show the thumb",
  },
];

const ICONS: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(
      `<p>Shipping is free <span id="t" role="presentation" style="display:inline-flex;color:#d4d4d8">${STROKE}</span></p>`
    ),
    name: "faint presentational icon in plain text",
    why: "an icon marked as presentation is decoration, not a control or a graphic needed to understand the text",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton("color:#a1a1aa"),
    name: "ghost icon button with zinc-400 lucide icon",
    why: "the icon is the only thing that says what the button does, 2.56:1",
  },
  {
    expect: { "#t": "none" },
    html: iconButton("color:#71717a"),
    name: "ghost icon button with zinc-500 icon",
    why: "4.83:1",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton("color:#d4d4d8"),
    name: "lucide stroke icon in zinc-300",
    why: "1.48:1",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton("color:#9ca3af", SOLID),
    name: "heroicons solid in gray-400",
    why: "2.54:1",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton("color:#a1a1aa;background:#f4f4f5;border-radius:6px"),
    name: "secondary icon button",
    why: "icon 2.33:1 against the button's own fill",
  },
  {
    expect: { "#t": "certain" },
    html: page(iconButton("color:#3f3f46;background:#18181b"), "#09090b"),
    name: "dark icon button",
    why: "zinc-700 on zinc-900 is 1.70:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<section style="color-scheme:dark;background:#09090b;padding:24px"><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#3f3f46">${STROKE}</button></section>`,
    name: "dark mode via color-scheme with an explicit background",
    why: "the background is known, 1.91:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.dark{background:#0a0a0a;color:#262626}</style><section class="dark" style="padding:24px"><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:inherit">${STROKE}</button></section>`,
    name: "dark mode via a class",
    why: "1.31:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>:root{color-scheme:dark}</style><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#3f3f46">${STROKE}</button>`,
    name: "dark color-scheme with no background set",
    why: "the browser's dark canvas is read from Canvas, and the icon is under 3:1 on it",
  },
  {
    expect: { "#t": "none" },
    html: iconButton("color:#d4d4d8", STROKE, "<span>Close</span>"),
    name: "icon button with visible text",
    why: "the text identifies the button",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton(
      "color:#d4d4d8",
      STROKE,
      `<span style="${SR_ONLY}">Close</span>`
    ),
    name: "shadcn close with sr-only text",
    why: "the hidden text is not visible, the icon still is the only cue",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button type="button" id="t" aria-label="Close" disabled style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</button>`
    ),
    name: "disabled icon button",
    why: "inactive",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/x" id="t" aria-label="Close" aria-disabled="true" style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</a>`
    ),
    name: "aria-disabled icon link",
    why: "inactive",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<button type="button" id="t" class="arrow is-disabled" aria-label="Previous" style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</button>`
    ),
    name: "code27.co carousel arrow with an is-disabled class",
    why: "it looks inactive at the first slide, but nothing in the markup says so",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<ul><li class="page-item disabled"><a href="#p" id="t" aria-label="Previous" style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</a></li></ul>`
    ),
    name: "Bootstrap pagination arrow in a disabled item",
    why: "the class sits on the item that holds only this link",
  },
  {
    expect: { "#t": "review", "#u": "certain", "#v": "certain" },
    html: page(
      ["pointer-events:none", "", "pointer-events:none"]
        .map(
          (style, at) =>
            `<button type="button" id="${"tuv"[at]}" aria-label="Slide ${at}" style="${ICON_BUTTON}${style}">${STROKE.replace("<svg", `<svg style="${at === 2 ? "color:#d4d4d8" : "opacity:0.2"}"`)}</button>`
        )
        .join("")
    ),
    name: "gq.com carousel arrow that is faded and takes no clicks",
    why: "it looks inactive at the first slide; an arrow that is only faded or only ignores the pointer does not",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div class="spinner disabled"><input aria-label="Quantity" value="1"><span><button type="button" id="t" aria-label="More" style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</button><button type="button" aria-label="Less">-</button></span></div>`
    ),
    name: "plus button of a number field with a disabled class (tereva.fr)",
    why: "the whole field is off until the shop has loaded, and the class is the only sign",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<form class="autocomplete-disabled"><p>Search the shop</p><button type="button" id="t" aria-label="Search" style="${ICON_BUTTON}color:#d4d4d8">${STROKE}</button></form>`
    ),
    name: "icon button in a form with autocomplete-disabled",
    why: "the class is about the form, not about the button",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      `<svg width="16" height="16" viewBox="0 0 24 24"><defs><linearGradient id="g"><stop offset="0" stop-color="#ddd"/><stop offset="1" stop-color="#eee"/></linearGradient></defs><path fill="url(#g)" d="M4 4h16v16H4z"/></svg>`
    ),
    name: "gradient-filled icon",
    why: "a gradient paint can't be measured as one color",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#ddd" d="M4 4h8v16H4z"/><path fill="#eee" d="M12 4h8v16h-8z"/></svg>'
    ),
    name: "two-color faint icon",
    why: "several colors, review",
  },
  {
    expect: { "#t": "none" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect fill="#fff" x="1" y="1" width="22" height="22" rx="11"/><path fill="#2b2b2b" d="M7 7h10v10H7z"/></svg>'
    ),
    name: "deguisetoi cart whose white plate lies on a white button",
    why: "a plate in the color of the button shows nothing, so only the dark cart counts",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect fill="#fff" x="1" y="1" width="22" height="22" rx="11"/><path fill="#ccc" d="M7 7h10v10H7z"/></svg>'
    ),
    name: "pale sign on a white plate on a white button",
    why: "the plate shows nothing, but white with a pale sign may also be a swatch with a rim",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><circle fill="#bbb" cx="12" cy="12" r="11"/><path fill="#fff" d="M7 7h10v10H7z"/></svg>'
    ),
    name: "white sign cut into a pale circle on a white button",
    why: "the circle may also be the rim of a white swatch",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "background:#e4e4e4",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect fill="#fff" x="1" y="1" width="22" height="22" rx="11"/><path fill="#ccc" d="M7 7h10v10H7z"/></svg>'
    ),
    name: "pale sign on a white plate on a gray button",
    why: "the plate shows on gray, so two colors are left",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect fill="#fff" x="1" y="1" width="22" height="22" rx="11"/><path fill="#ccc" d="M7 7h5v10H7z"/><path fill="#2b2b2b" d="M12 7h5v10h-5z"/></svg>'
    ),
    name: "two-tone sign on a white plate on a white button",
    why: "without the plate two colors are left, a pale one and a dark one",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#ddd"/></svg>'
    ),
    name: "white swatch with a faint rim on a white page",
    why: "white is the color to pick, so the pale rim is no sign",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ddd"/><circle cx="12" cy="12" r="11" fill="#fff"/></svg>'
    ),
    name: "white swatch whose rim is a pale circle under it",
    why: "white is the color to pick, however the rim is drawn",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect fill="#fff" x="1" y="1" width="22" height="22" rx="11"/><path fill="#2b2b2b" d="M7 7h5v10H7z"/><path fill="#ccc" d="M12 7h5v10h-5z"/></svg>'
    ),
    name: "two-tone sign on a white plate with the dark part first",
    why: "the order of the shapes does not change what is seen",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "",
      '<svg width="24" height="24" viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><path style="filter:brightness(5)" fill="#2b2b2b" d="M4 4h16v16H4z"/></svg>'
    ),
    name: "dark sign on a white plate that a filter turns pale",
    why: "the filter paints the sign near #d7d7d7, 1.4:1 on white",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "background:#fff linear-gradient(90deg,#fff,#222)",
      '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="#2b2b2b" d="M2 7h10v10H2z"/><path fill="#161616" d="M12 7h10v10H12z"/></svg>'
    ),
    name: "two dark colors on a button whose gradient runs from white to dark",
    why: "the right part of the sign meets a dark part of the gradient",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton(
      "color:#bbb",
      `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" fill-opacity=".5">${PATH}</svg>`
    ),
    name: "half-transparent icon",
    why: "one shape cannot overlap itself, so 50% #bbb on white is exactly #ddd, 1.36:1",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "color:#bbb",
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" fill-opacity=".5"><path d="M4 4h12v12H4z"/><path transform="translate(-20 0)" d="M28 8h12v12H28z"/></svg>'
    ),
    name: "half-transparent copy icon whose second square is moved into place by a transform",
    why: "the squares overlap on screen, where the overlap paints darker than either alone, so one color can't be measured",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button type="button" id="t" aria-label="Back to top" style="${ICON_BUTTON}overflow-y:clip;color:#ddd"><span style="display:inline-flex;transform:translateY(150%)">${STROKE}</span></button>`
    ),
    name: "back-to-top button whose arrow waits below its clip until hover",
    why: "the button clips the parked arrow away entirely, so no icon is on the page to measure",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton(
      "color:#ddd;background-image:linear-gradient(#fff,#fafafa)"
    ),
    name: "faint icon on a button with a gradient background",
    why: "the icon stays under 1.4:1 on every tone of the gradient",
  },
  {
    expect: { "#t": "none" },
    html: iconButton(
      "color:#fff;background-image:linear-gradient(#1d4ed8,#6d28d9)"
    ),
    name: "clear icon on a button with a gradient background",
    why: "white holds 3:1 on every tone of the gradient",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "color:#fff;background-image:linear-gradient(90deg,#1d4ed8,#fff)"
    ),
    name: "icon on a button whose gradient runs from dark to white",
    why: "the icon is clear on one end and gone on the other",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "color:#2b2b2b;background-image:linear-gradient(90deg,#fff,#222)"
    ),
    name: "dark icon on a button whose gradient runs from white to dark",
    why: "the icon is clear on the page color and on one end, and gone on the other",
  },
  {
    expect: { "#t": "none" },
    html: `<div style="height:600px;padding:12px;background:#0b1020 radial-gradient(circle at 50% 100%,#a5b4fc,transparent 40%)"><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}background:none;color:#fff">${STROKE}</button></div>`,
    name: "white icon at the top of a dark section with a glow at the bottom",
    why: "the glow ends far from the icon",
  },
  {
    expect: { "#t": "none" },
    html: iconButton(
      "color:#ddd;background:linear-gradient(#000,#000) no-repeat 50% 50% / 16px 2px"
    ),
    name: "icon button that draws a bar with a gradient",
    why: "the bar may be the icon people see",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.fa-x::before{content:"\\f00d";font-family:"Font Awesome 6 Free";display:inline-block;width:1.25em;height:1em}</style>${iconButton("color:#bbb", '<i class="fa-x" aria-hidden="true"></i>')}`,
    name: "font awesome glyph in a pseudo-element",
    why: "a private-use glyph in #bbb, 1.92:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.fa-x::after{content:"\\f00d";font-family:"Font Awesome 6 Free";display:inline-block;width:1.25em;height:1em}</style>${iconButton("color:#bbb", '<i class="fa-x" aria-hidden="true"></i>')}`,
    name: "font awesome glyph in an after pseudo-element",
    why: "icon sets that append the glyph put it in ::after: #bbb, 1.92:1",
  },
  {
    expect: { "#a": "certain", "#b": "certain", "#c": "none" },
    html: `${["#bbb", "#949494"]
      .map(
        (color, at) =>
          `<button type="button" id="${at === 0 ? "a" : "c"}" aria-label="Close" style="${ICON_BUTTON}font:24px/1 Arial;color:${color}">×</button>`
      )
      .join(
        ""
      )}<a href="/next" id="b" aria-label="Next" style="font:24px/1 Arial;color:#bbb"><span aria-hidden="true">›</span></a>`,
    name: "close and next drawn with a character",
    why: "a lone × or › is an icon, not words, so it needs 3:1: #bbb is 1.92:1, #949494 is 3.03:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.plus::before{content:"+"}</style><button type="button" id="t" class="plus" aria-label="Add" style="${ICON_BUTTON}font:24px/1 Arial;color:#bbb"></button>`,
    name: "plus sign in a pseudo-element",
    why: "the sign is the only thing the button shows: #bbb, 1.92:1",
  },
  {
    expect: { "#a": "certain", "#b": "none", "#c": "none" },
    html: `${["a", "b"]
      .map(
        (id) =>
          `<input type="reset" id="${id}" aria-label="Clear" value="×" style="width:24px;height:24px;padding:0;border:0;border-radius:50%;font:16px/24px Arial;color:#fff;background:${id === "a" ? "#c2c2c2" : "#666"}">`
      )
      .join(
        ""
      )}<input type="text" id="c" aria-label="Size" value="×" style="border:1px solid #333;font:16px Arial;color:#ccc;background:#fff">`,
    name: "eow.alc.co.jp: reset button that shows a cross",
    why: "white on #c2c2c2 is 1.78:1 and on #666 5.74:1; a cross typed into a text field is a value, not an icon",
  },
  {
    expect: {
      "#a": "none",
      "#b": "none",
      "#c": "none",
      "#d": "none",
      "#e": "none",
    },
    html: `<style>.drawn{width:40px;height:40px;padding:0;border:0;background:#fff;font:24px/1 Arial;color:#bbb}.drawn{position:relative}.drawn::before{content:"";position:absolute;left:8px;top:8px;width:24px;height:24px}#a::before,#b::before,#c::before{background:${BLACK_CROSS}}#d::before{content:${BLACK_CROSS}}#e::before{background:#000;-webkit-mask:${BLACK_CROSS};mask:${BLACK_CROSS}}</style>${[
      "font-size:0",
      "text-indent:-9999px;overflow:hidden",
      "color:transparent",
      "font-size:0",
      "font-size:0",
    ]
      .map(
        (style, at) =>
          `<button type="button" id="${"abcde".charAt(at)}" class="drawn" aria-label="Close" style="${style}">×</button>`
      )
      .join("")}`,
    name: "hidden × in a button that draws its icon in a pseudo-element",
    why: "nobody sees the character, and the black cross is 21:1",
  },
  {
    expect: {
      ...Object.fromEntries(
        HIDDEN_SEATS.map((_, at) => [`#gone-${at}`, "none"])
      ),
      "#cut": "review",
      "#pushed": "review",
      "#small": "certain",
    },
    html: `<style>.seat{display:block;width:40px;height:40px;padding:0;border:0;background:#fff;font:24px/1 Arial;color:#bbb}.seat::before{content:"›"}#cut::before{display:block;clip-path:inset(100%)}#pushed::before{margin-left:60px}#small::before{position:absolute}</style>${HIDDEN_SEATS.map(
      (style, at) =>
        `<style>#gone-${at}::before{display:block;${style}}</style><button type="button" id="gone-${at}" class="seat" aria-label="Next"></button>`
    ).join(
      ""
    )}<button type="button" id="cut" class="seat" aria-label="Next"></button><button type="button" id="pushed" class="seat" aria-label="Next" style="white-space:nowrap;text-align:left"></button><div style="zoom:.5"><div style="height:200px"></div><button type="button" id="small" class="seat" aria-label="Next"></button></div>`,
    name: "› in ::before that is scaled away, cut, pushed out or zoomed",
    why: "a sign that is not drawn has no color, and zoom moves the sign with its button",
  },
  {
    expect: { "#a": "review", "#b": "none", "#c": "review" },
    html: page(
      `<style>.row{position:relative;height:60px}.row>div{position:absolute;inset:0;background:rgb(179,179,179)}.row button{position:relative;width:40px;height:40px;padding:0;border:0;background:none;font:24px/1 Arial;color:#fff}.row span{position:relative;display:block;width:40px}.row span::before{content:"";position:absolute;inset:0;background:rgba(0,0,0,.3)}</style>
      <div class="row"><div></div><button type="button" id="a" aria-label="Close" style="background:rgba(0,0,0,.3)">×</button></div>
      <div class="row"><div></div><span style="background:linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3))"><button type="button" id="b" aria-label="Close">×</button></span></div>
      <div class="row"><div></div><span><button type="button" id="c" aria-label="Close">×</button></span></div>`
    ),
    name: "white × under a see-through shade on a section as gray as the shade on the page",
    why: "the shade over the gray section gives 4.1:1, not the 2.1:1 over the white page",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>#t::before{content:"H";position:absolute;left:20px;top:20px;transform:translate(-50%,-50%);font-family:icomoon,serif;color:#fff}</style><a href="/2" id="t" aria-label="Next page" style="position:relative;display:block;width:40px;height:40px;font:24px/40px Arial;color:transparent;background:#f0c818">›</a>`,
    name: "lagranderecre.fr: icon over a transparent ›",
    why: "the only thing on the yellow link is the white icon, 1.63:1",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "certain" },
    html: ["font-size:0", "text-indent:-999px", "text-indent:2px"]
      .map(
        (style, at) =>
          `<input type="button" id="${"abc".charAt(at)}" aria-label="Close" value="×" style="width:40px;height:40px;padding:0;border:0;font:24px/1 Arial;color:#bbb;background:#fff;${style}">`
      )
      .join(""),
    name: "input button with its × hidden",
    why: "a × with no size or pushed out of the button is not painted, so there is no color to measure",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "certain" },
    html: `<style>.aside{position:relative;width:40px;height:40px;padding:0;border:0;background:#fff;font:24px/1 Arial;color:#fff}#a::after{content:"›";position:absolute;left:60px;top:8px}#b::after{content:"›";position:relative;left:60px}#c::after{content:"›";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#bbb}</style><div style="position:relative;height:90px;background:linear-gradient(90deg,#fff 40px,#222 40px)">${["a", "b"].map((id) => `<div><button type="button" id="${id}" class="aside" aria-label="Next"></button></div>`).join("")}</div><button type="button" id="c" class="aside" aria-label="Next"></button>`,
    name: "arrow drawn beside its button",
    why: "the arrow lies over the dark band, not over the white button; one centered in the button is 1.92:1",
  },
  {
    expect: Object.fromEntries(
      SEATS.map((_, at) => [`#seat-${at}`, "certain"])
    ),
    html: `<style>.seat{display:block;width:40px;height:40px;padding:0;border:0;background:#fff;font:24px/1 Arial;color:#bbb}.seat::before{content:"×"}.high{position:relative}</style>${SEATS.map(
      ([button, mark], at) =>
        `<style>#seat-${at}::before{${mark}}</style><div style="height:90px"><button type="button" id="seat-${at}" class="seat" aria-label="Close" style="${button}"></button></div>`
    ).join("")}`,
    name: "× placed inside its button in every way a pseudo-element allows",
    why: "the pale cross is on the white button each time: #bbb, 1.92:1",
  },
  {
    expect: { "#a": "review", "#b": "certain" },
    html: [
      ["a", "#345"],
      ["b", "#fff"],
    ]
      .map(
        ([id, section]) =>
          `<div style="position:relative;height:60px"><div style="position:absolute;inset:0;background:${section}"></div><div style="position:relative;padding:8px;background:rgba(0,0,0,.3)"><button type="button" id="${id}" aria-label="Menu" style="${ICON_BUTTON}color:#fff">${SOLID}</button></div></div>`
      )
      .join(""),
    name: "white icon in a see-through bar over a section",
    why: "over #345 the bar is dark and the icon 14:1, over white it is #b3b3b3 and the icon 2.10:1",
  },
  {
    expect: { "#t": "none" },
    html: `<style>#t::first-letter{color:#000}</style><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}font:24px/1 Arial;color:#bbb">×</button>`,
    name: "× colored by ::first-letter",
    why: "the character is painted black, 21:1",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<button type="button" id="a" aria-label="Hot" style="${ICON_BUTTON}font:24px/1 Arial;color:#ddd">🔥</button><button type="button" id="b" aria-label="Close" style="${ICON_BUTTON}font:24px/1 Arial;color:#ddd">✖</button>`,
    name: "emoji in a button",
    why: "an emoji paints in its own colors, and ✖ may be drawn as one",
  },
  {
    expect: { "#a": "review", "#b": "certain" },
    html: `<style>.shot{position:relative;width:200px;height:80px;background:#edeee2}.fill{display:block;width:200px;height:80px;background:#edeee2}.play{position:absolute;left:20px;top:20px;border:0;padding:0;background:none;color:#fff}</style>${[
      `<img class="fill" alt="" src="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="#123"/></svg>')}">`,
      '<div class="fill"></div>',
    ]
      .map(
        (under, at) =>
          `<div class="shot">${under}<button class="play" id="${at === 0 ? "a" : "b"}" aria-label="Play"><svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M4 2l18 10L4 22z"/></svg></button></div>`
      )
      .join("")}`,
    name: "legalstart.fr play button on a photo whose own fill is the color of the card",
    why: "the photo hides its fill, so the fill says nothing about what is behind the icon",
  },
  {
    expect: {
      "#clear": "review",
      "#deep": "review",
      "#corner": "review",
      "#photo-on-top": "review",
      "#plate": "certain",
      "#pulse": "review",
      "#quarter": "review",
      "#scrim": "review",
      "#slide": "certain",
      "#swap": "review",
      "#tick": "review",
    },
    html: `<style>.shot{position:relative;width:200px;height:80px;background:#fff}.shot>img{width:200px;height:80px}.play{width:24px;padding:12px;border-radius:50%;background:#fff;color:#ddd}.at{position:absolute;left:20px;top:16px}.scrim{position:absolute;inset:0}.scrim::after{content:"";position:absolute;z-index:1;inset:0;background:rgba(0,0,30,.8)}@keyframes fade{to{opacity:.1}}@keyframes swap{to{z-index:9}}#tick{appearance:none;margin:0;width:24px;height:24px;box-sizing:border-box;border:1px solid #ddd;background:#fff}</style>${[
      playOn("plate", 'class="play at"'),
      playOn("clear", 'class="play at" style="opacity:0.6"'),
      playOn("corner", 'class="play at" style="padding:0"'),
      playOn("quarter", 'class="play at" style="border-radius:0 0 0 100%"'),
      playOn("photo-on-top", 'class="play" style="margin-top:-60px"'),
      playOn(
        "pulse",
        'class="play at" style="animation:fade 9s infinite alternate step-end"'
      ),
      playOn("scrim", 'class="play at"', '<div class="scrim"></div>'),
      playOn(
        "swap",
        'class="play at" style="z-index:2"',
        '<div style="position:absolute;inset:0;background:#123;animation:swap 9s infinite step-end"></div>'
      ),
      `<div style="transform-style:preserve-3d">${playOn("deep", 'class="play at"')}</div>`,
      `<div style="overflow:hidden;transform-style:preserve-3d">${playOn("slide", 'class="play at"')}</div>`,
      `<div class="shot">${PHOTO}<input type="checkbox" class="at" id="tick" aria-label="Pick"></div>`,
    ].join("")}`,
    name: "play button with its own white plate on a photo",
    why: "an opaque plate hides the photo, #ddd on white is 1.35:1; a see-through or pulsing plate, one whose round corners cut the icon, one under the photo or a scrim, and a box that is compared with what lies around it prove nothing",
  },
  {
    expect: {
      "#big": "review",
      "#edge": "review",
      "#late": "review",
      "#left": "review",
      "#over": "review",
      "#padded": "review",
      "#raised": "review",
      "#round": "certain",
      "#second": "review",
      "#shown": "review",
      "#spaced": "review",
      "#stretched": "review",
      "#tall": "review",
      "#upper": "review",
      "#upright": "review",
      "#wide": "review",
    },
    html: `<style>@font-face{font-family:late;src:url("data:font/woff2;base64,AAAA")}.spot{position:relative;display:block;width:48px;height:48px;margin-top:-24px;border-radius:50%;background:#e48e00;color:#fff}.spot i{display:inline-block;box-sizing:border-box;width:48px;font:20px/48px icomoon,serif;text-align:center}.spot i::before{content:"H"}#second i::after{content:"H"}#upper i::before{content:"\\df"}#big i::before{font-size:16px}#padded i::before{padding-left:26px}#raised i::before{vertical-align:14px}#shown i::before{display:inline-block;width:46px;text-align:right}</style>${[
      spotOn("round", ""),
      spotOn("left", "text-align:left"),
      spotOn("tall", "height:48px;line-height:20px"),
      spotOn("wide", "text-indent:22px"),
      spotOn("edge", "padding-left:24px;font-size:14px;line-height:16px"),
      spotOn("second", ""),
      spotOn("big", "height:48px;font-size:60px"),
      spotOn("padded", ""),
      spotOn("late", "font-family:icomoon,late"),
      spotOn("over", "padding:0 22px"),
      spotOn("upper", "font-size:44px;text-transform:uppercase"),
      spotOn("raised", "height:48px"),
      spotOn("shown", ""),
      spotOn("spaced", "letter-spacing:26px"),
      spotOn(
        "upright",
        "height:30px;line-height:30px;writing-mode:vertical-rl"
      ),
      spotOn(
        "stretched",
        "width:16px;transform:scaleX(3);transform-origin:0 0"
      ),
    ].join("")}`,
    name: "4fence.it: a glyph centered in a box that fills its round button",
    why: "the glyph is drawn in the middle of the orange circle, white on #e48e00 is 2.57:1; a glyph that is not in the middle can reach past the round edge",
  },
  {
    expect: {
      "#cut": "review",
      "#front": "review",
      "#half": "review",
      "#pale": "certain",
      "#shade": "review",
      "#strong": "none",
    },
    html: `<style>.shot{position:relative;width:200px;height:80px;background:#fff}.shot>img{width:200px;height:80px}.shot>div{position:absolute;left:20px;top:16px;width:24px;padding:12px;border-radius:50%}</style>${[
      playOn("pale", 'style="background:rgba(255,255,255,.89);color:#b2b2b2"'),
      playOn(
        "shade",
        'style="background:rgba(255,255,255,.89);color:#b2b2b2"',
        '<span style="position:absolute;inset:0;z-index:2;background:rgba(0,0,0,.6)"></span>'
      ),
      playOn("half", 'style="background:rgba(255,255,255,.2);color:#b2b2b2"'),
      playOn("strong", 'style="background:rgba(255,255,255,.89);color:#333"'),
      playOn(
        "cut",
        'style="background:rgba(255,255,255,.89);color:#b2b2b2;padding:0"'
      ),
      playOn(
        "front",
        'style="background:rgba(255,255,255,.89);color:#b2b2b2"'
      ).replace(
        "</div></div>",
        `</div>${PHOTO.replace("<img", '<img style="position:absolute;left:0;top:0;opacity:.5"')}</div>`
      ),
    ].join("")}`,
    name: "ceudeprata.com.br favorite button on a white circle that lets 11% of a photo through",
    why: "#b2b2b2 on that circle is between 1.6 and 2.12 whatever the photo shows; a thinner circle, a circle that cuts the icon and a photo or a shade on top leave the answer open",
  },
  {
    expect: { "#t": "review" },
    html: `<style>body{background:#fff}</style><div style="position:relative;width:200px;height:80px"><button id="t" aria-label="Menu" style="${ICON_BUTTON}color:#fff">${SOLID}</button></div><div style="position:absolute;left:0;top:0;width:300px;height:200px;z-index:-1">${PHOTO}</div>`,
    name: "white menu icon on a hero photo with a negative z-index",
    why: "the fill of body moves to the page canvas, so the photo paints over it",
  },
  {
    expect: { "#t": "certain" },
    html: iconButton(
      "color:#bbb",
      '<span class="material-icons" style="font-family:\'Material Icons\';font-size:16px" aria-hidden="true">close</span>'
    ),
    name: "material icons ligature",
    why: "an icon font ligature is an icon, not text",
  },
  {
    expect: { "#t": "certain" },
    html: `<style>.lig::before{content:"close";font:16px "Material Icons"}</style>${iconButton("color:#bbb", '<i class="lig" aria-hidden="true"></i>')}`,
    name: "material icons ligature in a pseudo-element",
    why: "the icon font is set on the pseudo-element, not on its host: #bbb, 1.92:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/" id="t" aria-label="Acme home" style="${ICON_BUTTON}color:#eee">${SOLID}</a>`
    ),
    name: "home logo link",
    why: "logos are exempt",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="/" id="t" aria-label="Close" style="${ICON_BUTTON}color:#eee">${SOLID}</a>`
    ),
    name: "root link that a base element sends to another site",
    setup: (root) => {
      const base = document.createElement("base");

      base.href = "https://example.com/x/";
      root.prepend(base);
    },
    why: "the link leaves for another origin, so it is no home logo; #eee on white fails 1.4.11",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/about" id="t" class="site-logo" aria-label="Acme" style="${ICON_BUTTON}color:#eee">${SOLID}</a>`
    ),
    name: "link with a logo class",
    why: "logos are exempt",
  },
  ...[
    '<span class="logo-svg">SVG</span>',
    '<span class="header__brand">SVG</span>',
  ].map((inner) => ({
    expect: { "#t": "none" as const },
    html: page(
      `<a href="/integrations/acme" id="t" aria-label="Acme" style="${ICON_BUTTON}color:#eee">${inner.replace("SVG", SOLID)}</a>`
    ),
    name: `link with a logo class around the picture: ${inner} (onesignal.com)`,
    why: "logos are exempt",
  })),
  {
    expect: {
      "#a": "review",
      "#b": "review",
      "#c": "certain",
      "#d": "certain",
    },
    html: page(
      `<div class="footer-social"><ul><li><a href="mailto:" id="a" aria-label="Follow us" style="${ICON_BUTTON}color:#eee">${SOLID}</a></li></ul></div><a href="mailto:" class="social-link" id="b" aria-label="Follow us" style="${ICON_BUTTON}color:#eee">${SOLID}</a><div class="footer-tools"><a href="/map" id="c" aria-label="Map" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div><div class="social-feed"><button id="d" aria-label="Next" style="${ICON_BUTTON}color:#eee">${SOLID}</button></div>`
    ),
    name: "navyteams.com social icons with an unfinished link",
    why: "an icon in a row of social links is most often a logo, a button beside them is not",
  },
  {
    expect: {
      "#a": "certain",
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
    },
    html: page(
      `<div class="social-icons"><a href="mailto:info@shop.test" id="a" aria-label="Email us" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div><div class="header-social"><a href="/cart" id="b" aria-label="Cart" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div><div class="social-feed"><a href="javascript:next()" id="d" aria-label="Next" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div><div class="social-proof"><a href="#next" id="c" aria-label="Next review" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div>`
    ),
    name: "icons in a social row that lead to mail, a cart and the next review",
    why: "the link says what the icon does, so it is no logo",
  },
  {
    expect: { "#a": "none", "#b": "review", "#c": "certain" },
    html: page(
      `<div class="partner-logos"><a href="/acme" id="a" aria-label="Acme" style="color:#eee"><svg width="80" height="24" viewBox="0 0 80 24" fill="currentColor">${PATH}</svg></a><a href="/bolt" id="b" aria-label="Bolt" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div><div class="menu-catalogos"><a href="/list" id="c" aria-label="List" style="${ICON_BUTTON}color:#eee">${SOLID}</a></div>`
    ),
    name: "links in a strip of partner logos",
    why: "a wide picture in the strip is a logo, a small one may be, and catalogos has nothing to do with logos",
  },
  {
    expect: {
      "#a": "review",
      "#b": "certain",
      "#c": "certain",
      "#d": "certain",
      "#e": "certain",
      "#f": "certain",
    },
    html: page(
      `<svg width="0" height="0" style="position:absolute"><symbol id="arrow" viewBox="0 0 68 32"><path d="M2 14h50v-6l14 8-14 8v-6H2z"/></symbol></svg><a href="/next" id="f" aria-label="Next slide" style="color:#eee">${wide('<use href="#arrow"/>')}</a><a href="/new" id="a" aria-label="Back to start" style="color:#eee">${wide(LETTERS)}</a><a href="/map" id="b" aria-label="Map" style="color:#eee">${wide(LETTERS, 60)}</a><button id="c" aria-label="Menu" style="border:0;padding:0;background:none;color:#eee">${wide(LETTERS)}</button><a href="/next" id="d" aria-label="Next slide" style="color:#eee">${wide('<path d="M2 14h50v-6l14 8-14 8v-6H2z"/>')}</a><a href="/box" id="e" aria-label="Basket" style="color:#eee">${wide('<path d="M22 4h8v8h-8zM34 4h8v8h-8zM22 18h8v8h-8zM34 18h8v8h-8z"/>')}</a>`
    ),
    name: "wide drawing in a link to a start page (posti.fi)",
    why: "several shapes that run at least twice as wide as tall are most often a wordmark, and logos are exempt; a long arrow and a small icon in a wide svg are not",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="/en" id="t" class="text-brand" aria-label="Acme" style="${ICON_BUTTON}color:#eee">${SOLID}</a>`
    ),
    name: "link that is painted in the brand color",
    why: "it may be the logo of the site",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/pay" id="t" aria-label="Acme Pay" style="${ICON_BUTTON}color:#eee"><svg class="icon icon-tabler icon-tabler-brand-acme" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">${PATH}</svg></a>`
    ),
    name: "link with a Tabler brand icon",
    why: "logos are exempt",
  },
  {
    expect: { "#a": "certain", "#b": "certain", "#c": "certain" },
    html: page(
      `<button id="a" class="icon-logout" aria-label="Sign out" style="${ICON_BUTTON}color:#eee">${SOLID}</button>
      <button id="b" class="text-brand-300" aria-label="Search" style="${ICON_BUTTON}color:#eee">${SOLID}</button>
      <button id="c" aria-label="Menu" style="${ICON_BUTTON}color:#eee"><span class="branding-slot">${SOLID}</span></button>`
    ),
    name: "icon buttons whose class only looks like a logo",
    why: "a logout icon and an icon in the brand color are no logos: #eee on white",
  },
  {
    expect: {
      "#t": "review",
      "#low": "certain",
      "#beside": "certain",
      "#small": "certain",
      "#hidden": "certain",
      "#broken": "certain",
      "#plate": "certain",
    },
    html: page(
      `<div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><a href="/w" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:10px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><a href="/w" id="low" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:190px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px;display:flex;align-items:center;justify-content:center"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="max-width:100%"></a><a href="/w" id="beside" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:224px;top:10px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="width:40px"></a><a href="/w" id="small" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:10px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="display:none"></a><a href="/w" id="hidden" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:10px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" src="/__pomitka/gone.png" data-src="/__pomitka/gone.png" style="width:100%"></a><a href="/w" id="broken" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:10px;color:#cecece">${SOLID}</a></div><div style="position:relative;width:300px;height:240px;background:#fff"><a href="/p" aria-label="Set" style="display:block;width:220px;height:160px"><img alt="" loading="lazy" src="/__pomitka/hold/product-photo" style="width:100%"></a><div style="position:absolute;inset:0;background:#fff"></div><a href="/w" id="plate" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:150px;top:10px;color:#cecece">${SOLID}</a></div>`
    ),
    name: "goodlookin.pl heart over a photo that has no size before it loads",
    why: "the frame keeps the room for the photo, so the photo comes under the mark; a small, hidden or broken photo, one under an opaque box and a mark below or beside the frame leave the failure alone",
  },
  {
    expect: {
      "#a": "review",
      "#b": "review",
      "#c": "certain",
      "#d": "certain",
    },
    html: page(
      `<div style="position:relative;width:300px;height:160px;background:#f7f7f7"><amp-img src="/vi/0.jpg" style="display:block;height:160px"></amp-img><a href="/v" id="a" aria-label="Play" style="${ICON_BUTTON}position:absolute;left:130px;top:60px;color:#fff">${SOLID}</a></div>
      <div style="position:relative;width:300px;height:160px;background:#f7f7f7"><div data-bg="/photo.jpg" class="lazy" style="height:160px"></div><a href="/v" id="b" aria-label="Play" style="${ICON_BUTTON}position:absolute;left:130px;top:60px;color:#fff">${SOLID}</a></div>
      <div style="position:relative;width:300px;height:160px;background:#f7f7f7"><amp-img src="/vi/0.jpg" style="display:block;height:100px"></amp-img><a href="/v" id="c" aria-label="Play" style="${ICON_BUTTON}position:absolute;left:130px;top:110px;color:#fff">${SOLID}</a></div>
      <div style="position:relative;width:300px;height:160px;background:#f7f7f7"><amp-img src="/vi/0.jpg" style="display:block;height:160px"></amp-img><span style="position:absolute;left:100px;top:40px;padding:20px;background:#f7f7f7"><a href="/v" id="d" aria-label="Play" style="${ICON_BUTTON}color:#fff">${SOLID}</a></span></div>`
    ),
    name: "diariopanorama.com play button over a photo that has not loaded",
    why: "the photo comes under the icon on scroll, unless it ends above the icon or a filled box keeps it out",
  },
  {
    expect: { "#a": "review", "#b": "certain" },
    html: page(
      `<div style="position:relative;width:300px;height:160px;background:#fff"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-offline-src="/shirt.jpg" style="display:block;width:300px;height:160px;visibility:hidden"><div role="button" tabindex="0" id="a" aria-label="Add to favorites" style="${ICON_BUTTON}position:absolute;left:0;top:0;color:#fff">${SOLID}</div></div>
      <div style="position:relative;width:300px;height:160px;background:#fff"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" style="display:block;width:300px;height:160px;visibility:hidden"><div role="button" tabindex="0" id="b" aria-label="Add to favorites" style="${ICON_BUTTON}position:absolute;left:0;top:0;color:#fff">${SOLID}</div></div>`
    ),
    name: "koroshishop.com heart over a photo the page hides until it loads",
    why: "the hidden placeholder names the photo to come, while a hidden picture that names none stays hidden",
  },
  {
    expect: { "#a": "certain", "#b": "review" },
    html: page(
      `<div style="position:relative;height:60px">${PHOTO}</div>
      <section style="position:relative;z-index:5;margin-top:-50px;width:200px;padding:10px;border-radius:12px;background:#fff"><button type="button" role="switch" id="a" aria-checked="false" aria-label="Wheelchair" style="display:block;width:52px;height:32px;margin:10px;padding:4px;border:0;border-radius:16px;background:#dfdfdf"><i style="display:block;width:24px;height:24px;border-radius:50%;background:#fff"></i></button></section>
      <div style="position:relative;height:60px">${PHOTO}</div>
      <section style="margin-top:-50px;width:200px;padding:10px;border-radius:12px;background:#fff"><button type="button" role="switch" id="b" aria-checked="false" aria-label="Wheelchair" style="display:block;width:52px;height:32px;margin:10px;padding:4px;border:0;border-radius:16px;background:#dfdfdf"><i style="display:block;width:24px;height:24px;border-radius:50%;background:#fff"></i></button></section>`
    ),
    name: "samar.es gray switch on a white card that overlaps a photo",
    why: "a filled card hides the photo when it paints above it, and does not when the photo is on top",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<a href="http://docs.localhost:3000/start" id="t" aria-label="Docs" style="${ICON_BUTTON}color:#ddd">${SOLID}</a>`
    ),
    name: "icon that links to another local dev server",
    why: "every loopback host is the project itself",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="https://lin.ee/hHuq41B" id="t" aria-label="Chat" style="${ICON_BUTTON}color:#00b900">${SOLID}</a>`
    ),
    name: "fujiking.co round LINE logo that links to a chat",
    why: "an icon that leads to another site is most often its logo",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="https://github.com/acme" id="t" aria-label="GitHub" style="${ICON_BUTTON}color:#ccc">${SOLID}</a>`
    ),
    name: "faint github brand link",
    why: "the icon may be a logo, review",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite icon",
    why: "the symbol sets no colors, so the path takes the currentColor fill from the use: #ccc on white is 1.6:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/p" id="t" aria-label="Product" style="display:inline-flex;color:#ccc"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="16" height="16" alt="">${SOLID}</a>`
    ),
    name: "link with an image and an icon",
    why: "image content can't be measured",
  },
  {
    expect: { "#t": "none" },
    html: iconButton("color:#ccc", STROKE + SOLID),
    name: "two icons",
    why: "not a single icon, left out",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "color:#ccc",
      STROKE.replace(
        'aria-hidden="true"',
        'aria-hidden="true" style="filter:drop-shadow(0 0 1px #000)"'
      )
    ),
    name: "icon with a drop-shadow filter",
    why: "a filter changes the painted color, review",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="background-image:linear-gradient(45deg,#228be6,#22b8cf);padding:8px"><button type="button" id="t" aria-label="Close banner" style="${ICON_BUTTON}color:#fff;background:rgba(255,255,255,.2)">${STROKE}</button></div>`
    ),
    name: "close icon on a gradient banner (mantine.dev)",
    why: "white reaches 2.7:1 at most on the tones of the gradient under a 20% white fill",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<p style="margin:0;height:60px;background:#fff">Text under the banner</p><div style="position:fixed;inset:0 0 auto;background-image:linear-gradient(45deg,#228be6,#22b8cf);padding:8px"><button type="button" id="t" aria-label="Close banner" style="${ICON_BUTTON}color:#fff;background:rgba(255,255,255,.2)">${STROKE}</button></div>`
    ),
    name: "close icon on a fixed gradient banner over the page",
    why: "the gradient is opaque, so the page under it never shows",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div style="background-image:linear-gradient(45deg,#1e3a8a,#5b21b6);padding:8px"><button type="button" id="t" aria-label="Close banner" style="${ICON_BUTTON}color:#fff;background:none">${STROKE}</button></div>`
    ),
    name: "close icon on a dark gradient banner",
    why: "white holds 3:1 on every tone",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="background-image:linear-gradient(90deg,#1e3a8a,#fff 60px);padding:8px"><button type="button" id="t" aria-label="Close banner" style="${ICON_BUTTON}color:#fff;background:none">${STROKE}</button></div>`
    ),
    name: "close icon where the banner's gradient turns white",
    why: "the icon crosses tones on both sides of 3:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="position:relative;width:48px;height:48px"><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc">${STROKE}</button><div style="position:absolute;inset:0;background:#000"></div></div>`
    ),
    name: "icon button covered by another box",
    why: "another element overlaps it, confirmed only by a person",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="height:3000px"></div><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc">${STROKE}</button>`
    ),
    name: "offscreen icon button",
    why: "decided below the fold, without scrolling",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="position:fixed;inset:0;z-index:9;pointer-events:none"><div style="margin:0 auto;width:320px;height:60px;background:#000"></div></div><div style="height:3000px"></div><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}color:#ccc">${STROKE}</button>`
    ),
    name: "conforama.it icon below the fold under a clear fixed layer with a cookie banner",
    why: "the banner rests at the top and the layer around it paints nothing",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="position:fixed;inset:0;z-index:9;pointer-events:none;border-bottom:4px solid #000"><div style="margin:0 auto;width:320px;height:60px;background:#000"></div></div><div style="height:3000px"></div><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}color:#ccc">${STROKE}</button>`
    ),
    name: "icon below the fold under a fixed layer with a border",
    why: "the border meets the icon on scroll",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="position:relative;isolation:isolate;width:200px;height:90px"><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:40px;top:20px;color:#ccc">${STROKE}</button><progress value=".6" style="position:absolute;z-index:2;left:50px;top:20px;width:120px;height:30px;background:none"></progress></div>`
    ),
    name: "icon partly under a progress bar with a clear background",
    why: "the browser draws the bar",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="position:relative;isolation:isolate;width:200px;height:90px"><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:40px;top:20px;color:#ccc">${STROKE}</button><div style="position:absolute;z-index:2;left:50px;top:20px;width:120px;height:30px;border:0 solid;border-image:linear-gradient(#000,#000) 1/40px"></div></div>`
    ),
    name: "icon partly under a border image with no border width",
    why: "the image paints without a border",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="position:relative;isolation:isolate;width:200px;height:90px"><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:40px;top:20px;color:#ccc">${STROKE}</button><div style="position:absolute;z-index:2;left:50px;top:20px;width:120px;height:30px;overflow-y:scroll"></div></div>`
    ),
    name: "icon partly under a clear scroller",
    why: "its scrollbar may paint over the icon",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>div *::before{content:"";display:none}</style><div style="position:relative;isolation:isolate;width:200px;height:90px"><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:40px;top:20px;color:#ccc">${STROKE}</button><progress value=".6" style="position:absolute;z-index:2;left:50px;top:20px;width:120px;height:30px;background:none"></progress></div>`
    ),
    name: "icon partly under a progress bar on a page that styles every ::before",
    why: "the browser draws the bar, and no pseudo-element is drawn",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>div *::before{content:"";display:none}</style><div style="position:relative;isolation:isolate;width:200px;height:90px"><button type="button" id="t" aria-label="Save" style="${ICON_BUTTON}position:absolute;left:40px;top:20px;color:#ccc">${STROKE}</button><div style="position:absolute;z-index:2;left:50px;top:20px;width:120px;height:30px;overflow-y:scroll"></div></div>`
    ),
    name: "icon partly under a clear scroller on a page that styles every ::before",
    why: "the page styles pseudo-elements, and none of them is drawn here",
  },
  {
    expect: { "#t": "none" },
    html: iconButton(
      "color:#ccc",
      '<span aria-hidden="true" style="display:inline-block;width:16px;height:16px;background:currentColor;-webkit-mask:url(data:image/svg+xml,%3Csvg%3E%3C/svg%3E);mask:url(data:image/svg+xml,%3Csvg%3E%3C/svg%3E)"></span>'
    ),
    name: "css mask icon",
    why: "the mask shape is not read, left out",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button" id="t" aria-label="Bold" aria-pressed="false" style="${ICON_BUTTON}color:#ccc">${STROKE}</button>`
    ),
    name: "icon toggle button",
    why: "pressed state aside, the icon is the only cue, 1.61:1",
  },
  {
    expect: { "#t": "none" },
    html: iconButton(
      "color:#ccc",
      STROKE.replace('aria-hidden="true"', 'style="display:none"')
    ),
    name: "icon hidden with display none",
    why: "nothing visible",
  },
  {
    expect: { "#t": "none" },
    html: page(`<a id="t" style="${ICON_BUTTON}color:#ccc">${STROKE}</a>`),
    name: "anchor without href",
    why: "not a link or a control",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button type="button" id="t" aria-label="Menu" style="${ICON_BUTTON}color:#ccc;background:#18181b;border-radius:6px">${STROKE}</button>`
    ),
    name: "light icon on a dark button",
    why: "12:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div role="button" tabindex="0" id="t" aria-label="More" style="${ICON_BUTTON}color:#ddd">${SOLID}</div>`
    ),
    name: "div role button with an icon",
    why: "1.36:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#fff;background:#d4d4d8">${STROKE}</button>`
    ),
    name: "white icon on a light grey button",
    why: "white on zinc-300 is 1.48:1 against the button fill",
  },
];

const ICON = (color: string): string =>
  `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="color:${color}"><path fill="currentColor" d="M2 2h16v16H2z"/></svg>`;

const FOOTER = (layer: string): string =>
  `<footer style="position:relative;padding:40px 24px"><div style="pointer-events:none;position:absolute;inset:0;z-index:-10;border-top:1px solid #eee;${layer}"></div><div role="radiogroup" aria-label="Theme switcher" style="display:flex;gap:8px"><button type="button" id="t" role="radio" aria-checked="false" aria-label="Light" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:1px solid transparent;border-radius:4px;background:transparent">${ICON("rgb(207, 205, 202)")}</button></div></footer>`;

const MOON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z" stroke="currentColor" stroke-width="2"/></svg>';

const SEGMENT =
  "display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;border-radius:999px";

type Segments = {
  group: string;
  on: string;
  off: string;
  peer?: string;
};

const segments = ({ group, on, off, peer = "" }: Segments): string =>
  `<div role="radiogroup" aria-label="Theme" style="display:inline-flex;padding:2px;border-radius:999px;background:${group}"><button type="button" role="radio" aria-checked="false" aria-label="Light theme" style="${SEGMENT};background:transparent;color:${off}${peer}">${MOON}</button><button type="button" role="radio" id="t" aria-checked="true" aria-label="Dark theme" style="${SEGMENT};${on}">${MOON}</button></div>`;

const AFFECT_DARK: Segments = {
  group: "rgba(255,255,255,.05)",
  off: "#8f8f8f",
  on: "background:#19191b;box-shadow:0 0 0 1px #262628,0 1px 2px rgba(0,0,0,.06);color:#ededed",
};

const AFFECT_LIGHT: Segments = {
  group: "rgba(0,0,0,.04)",
  off: "#737373",
  on: "background:#fff;box-shadow:0 0 0 1px #e5e5e5,0 1px 2px rgba(0,0,0,.06);color:#0a0a0a",
};

const baseTabs = (indicator: string): string =>
  page(
    `<div role="tablist" style="position:relative;display:flex"><button type="button" role="tab" id="t" aria-selected="true" style="border:0;background:#1a1d1b;padding:8px 12px;font:inherit;color:#eee">Connect your agent</button><button type="button" role="tab" aria-selected="false" style="border:0;background:none;padding:8px 12px;font:inherit;color:#eee">Create a site</button><span style="position:absolute;bottom:0;height:1px;${indicator}"></span></div>`,
    "#0f1210"
  );

const OTHERS: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(segments(AFFECT_DARK), "#121213"),
    name: "affectui.com theme segments, dark",
    why: "the moon identifies the control at 15:1 on its pill, and its color differs from its neighbor's, which marks the state",
  },
  {
    expect: { "#t": "none" },
    html: page(segments(AFFECT_LIGHT)),
    name: "affectui.com theme segments, light",
    why: "the icon is 19.8:1 on the white pill, and its color differs from its neighbor's",
  },
  {
    expect: { "#t": "review" },
    html: page(
      segments({
        ...AFFECT_DARK,
        on: AFFECT_DARK.on.replace("#ededed", "#8f8f8f"),
      }),
      "#121213"
    ),
    name: "theme segments that mark the selected one only with a faint pill",
    why: "both icons share a color, so the 1.1:1 ring is the only state cue, review",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      segments({
        ...AFFECT_LIGHT,
        on: AFFECT_LIGHT.on.replace("#0a0a0a", "#c4c4c4"),
      })
    ),
    name: "theme segments whose selected icon is faint on its pill",
    why: "the icon is what identifies the control, and it is 1.7:1 on the white pill",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div role="radiogroup" aria-label="Theme" style="display:inline-flex;gap:2px;padding:2px;border-radius:999px;box-shadow:0 0 0 1px #ebebeb"><button type="button" role="radio" aria-checked="false" aria-label="System" style="${SEGMENT};background:transparent;color:#666">${MOON}</button><button type="button" role="radio" id="t" aria-checked="true" aria-label="Light" style="${SEGMENT};background:#fff;box-shadow:0 0 0 1px #ebebeb,0 1px 2px rgba(0,0,0,.08);color:#171717">${MOON}</button><button type="button" role="radio" aria-checked="false" aria-label="Dark" style="${SEGMENT};background:transparent;color:#666">${MOON}</button></div>`
    ),
    name: "geist theme switcher",
    why: "the selected icon is darker than the others and 17.9:1 on its white pill",
  },
  {
    expect: { "#t": "review" },
    html: page(
      segments({
        group: "#fff",
        off: "#767676",
        on: "background:#eff6ff;border:1px solid #767676;color:#aaa",
        peer: ";border:1px solid #767676",
      })
    ),
    name: "icon radio cards with their own borders and a faint selected icon",
    why: "the border is the radio, so the faint icon is a check mark inside it, review",
  },
  {
    expect: { "#t": "certain" },
    html: FOOTER("background:#fff"),
    name: "mintlify.com footer theme switch over a sunk layer that paints the page color",
    why: "the layer under it paints the measured background, 1.58:1",
  },
  {
    expect: { "#t": "review" },
    html: FOOTER("background:#fff;transform:rotate(2deg)"),
    name: "theme switch over a rotated sunk layer",
    why: "a transformed layer is not read as a flat box",
  },
  {
    expect: { "#t": "review" },
    html: FOOTER("background:#fff;clip-path:circle(40%)"),
    name: "theme switch over a clipped sunk layer",
    why: "the clip may cut the layer away under it",
  },
  {
    expect: { "#t": "review" },
    html: FOOTER("background:#fff;border-radius:60px"),
    name: "theme switch inside a rounded corner of the sunk layer",
    why: "the corner may leave it uncovered",
  },
  {
    expect: { "#t": "review" },
    html: FOOTER("background:#1e1e1e"),
    name: "theme switch over a sunk layer in another color",
    why: "the layer under it changes the background",
  },
  {
    expect: { "#t": "review" },
    html: FOOTER(
      "background:#fff linear-gradient(#000, #000) no-repeat 0 0 / 100% 50%"
    ),
    name: "theme switch over a sunk layer with an image",
    why: "the layer paints more than its color",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<span style="position:relative;display:flex;width:200px;height:20px;align-items:center"><span style="flex:1;height:4px;background:#e4e4e7"></span><span role="slider" id="t" tabindex="0" aria-valuenow="50" aria-label="Volume" style="position:absolute;left:50%;display:block;width:16px;height:16px;border-radius:50%;background:#fff;border:1px solid #ddd"></span></span>'
    ),
    name: "slider thumb with a faint border",
    why: "the thumb's edge is 1.36:1, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<span style="position:relative;display:flex;width:200px;height:20px;align-items:center"><span style="flex:1;height:4px;background:#e4e4e7"></span><span role="slider" id="t" tabindex="0" aria-valuenow="50" aria-label="Volume" style="position:absolute;left:50%;display:block;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #18181b"></span></span>'
    ),
    name: "radix slider thumb",
    why: "dark ring",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div style="position:relative;width:400px;height:40px;background:#000"><div role="slider" id="t" tabindex="0" aria-label="Seek slider" aria-valuemin="0" aria-valuemax="212" aria-valuenow="40" style="position:absolute;left:12px;right:12px;bottom:12px;height:5px;background:rgba(255,255,255,0.2)"></div></div>'
    ),
    name: "youtube.com seek bar with role slider",
    why: "a 5 px bar is the track, not a thumb; the rule judges thumbs only",
  },
  {
    expect: { "#t": "review", "#u": "none" },
    html: page(
      '<div role="tablist" style="display:flex"><button role="tab" id="t" aria-selected="true" style="border:0;border-bottom:2px solid #ddd;background:none;padding:8px;font:inherit;color:#111">Account</button><button role="tab" id="u" aria-selected="false" style="border:0;border-bottom:2px solid transparent;background:none;padding:8px;font:inherit;color:#111">Password</button></div>'
    ),
    name: "tab marked only by a faint underline",
    why: "the selected state shows only as a 1.36:1 line, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="tablist" style="display:flex"><button role="tab" id="t" aria-selected="true" style="border:0;border-bottom:2px solid #2563eb;background:none;padding:8px;font:inherit;color:#111">Account</button><button role="tab" aria-selected="false" style="border:0;border-bottom:2px solid transparent;background:none;padding:8px;font:inherit;color:#111">Password</button></div>'
    ),
    name: "tab with a blue underline",
    why: "5.17:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="tablist" style="display:flex"><button role="tab" id="t" aria-selected="true" style="border:0;border-bottom:2px solid #ddd;background:none;padding:8px;font:inherit;color:#111;font-weight:600">Account</button><button role="tab" aria-selected="false" style="border:0;border-bottom:2px solid transparent;background:none;padding:8px;font:inherit;color:#666">Password</button></div>'
    ),
    name: "tab whose text also changes",
    why: "the text carries the state too",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<div role="radiogroup" style="display:inline-flex;background:#fff;padding:2px"><button type="button" role="radio" id="t" aria-checked="true" style="border:0;background:#f4f4f5;padding:4px 12px;font:inherit;color:#111">Day</button><button type="button" role="radio" aria-checked="false" style="border:0;background:transparent;padding:4px 12px;font:inherit;color:#111">Week</button></div>'
    ),
    name: "segmented control with a faint selected fill",
    why: "1.10:1 fill is the only state cue, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="radiogroup" style="display:inline-flex"><button type="button" role="radio" id="t" aria-checked="true" style="border:0;background:#18181b;color:#fff;padding:4px 12px;font:inherit">Day</button><button type="button" role="radio" aria-checked="false" style="border:0;background:transparent;color:#111;padding:4px 12px;font:inherit">Week</button></div>'
    ),
    name: "segmented control with a dark selected fill",
    why: "strong fill and text change",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<div role="group" style="display:inline-flex"><button type="button" id="t" aria-pressed="true" style="border:0;background:#f4f4f5;padding:4px 12px;font:inherit;color:#111">Bold</button><button type="button" aria-pressed="false" style="border:0;background:transparent;padding:4px 12px;font:inherit;color:#111">Italic</button></div>'
    ),
    name: "toggle group with a faint pressed fill",
    why: "1.10:1, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<style>[role=tab]::before{content:"";position:absolute;inset:0;pointer-events:none}</style><div role="tablist" style="display:flex"><button role="tab" id="t" aria-selected="true" style="position:relative;border:0 solid #2563eb;background:none;padding:8px;font:inherit;color:#111">Account</button><button role="tab" aria-selected="false" style="position:relative;border:0 solid transparent;background:none;padding:8px;font:inherit;color:#111">Password</button></div>'
    ),
    name: "tabs with a focus-ring layer whose active border color sits on a zero-width border",
    why: "a border with no width paints nothing, so nothing marks the tab to measure",
  },
  {
    expect: { "#t": "none" },
    html: baseTabs("left:0;width:162px;background:#eee"),
    name: "base ui tabs with a faint fill and a sliding indicator",
    why: "the indicator line under the selected tab is 16.2:1, though its fill is faint",
  },
  {
    expect: { "#t": "review" },
    html: baseTabs("left:162px;width:120px;background:#eee"),
    name: "base ui tabs whose indicator sits under another tab",
    why: "the line marks a different tab, and the selected fill is faint, review",
  },
  {
    expect: { "#t": "review" },
    html: baseTabs("left:0;width:162px;background:#2a2d2b"),
    name: "base ui tabs with a faint indicator",
    why: "the line is 1.35:1 and the selected fill is faint, review",
  },
  {
    expect: { "#t": "review" },
    html: baseTabs("left:0;width:162px;background:#eee;visibility:hidden"),
    name: "base ui tabs whose indicator is hidden",
    why: "a hidden line marks nothing, and the selected fill is faint, review",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div role="tablist"><button role="tab" id="t" aria-selected="true">Account</button><button role="tab" aria-selected="false">Password</button></div>'
    ),
    name: "unstyled tabs",
    why: "no painted difference, nothing to measure",
  },
];

const BOUNDARY: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(
      '<div style="display:inline-block;border:1px solid #333;padding:2px"><input id="t" style="border:0;outline:0;background:#f7f7f7;width:180px"></div>'
    ),
    name: "faint field fill inside a dark-bordered wrapper",
    why: "the wrapper's border is the edge",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<div style="display:inline-block;border:1px solid #eee;padding:2px"><input id="t" style="border:0;outline:0;background:#f7f7f7;width:180px"></div>'
    ),
    name: "faint field fill inside a faint wrapper",
    why: "no edge reaches 3:1",
  },
  {
    expect: { "#t": "review" },
    html: `<style>:root{color-scheme:dark}</style><input id="t" style="border:1px solid #555;background:transparent;width:180px">`,
    name: "field on the browser's dark canvas",
    why: "the canvas is read from Canvas, not guessed as white, and the border is under 3:1 on it",
  },
  {
    expect: { "#t": "none" },
    html: page(
      '<div style="position:relative;width:180px"><input id="t" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;background:#fff"><span>#FF0000</span></div>'
    ),
    name: "form field kept as one hidden pixel (chakra-ui.com)",
    why: "nobody sees the field, so it needs no edge",
  },
];

const THUMBS_DOWN =
  "M17 13H20C20.5523 13 21 12.5523 21 12L21 5C21 4.44772 20.5523 4 20 4H17M17 13L17 4M17 13L13.301 20.4505C13.1339 20.7871 12.7905 21 12.4147 21V21C11.1917 21 10.2572 19.9046 10.4456 18.6919L11.0192 15L5.98994 15C4.17839 15 2.78316 13.3959 3.02793 11.5947L3.70735 6.59466C3.90933 5.1082 5.17443 4 6.66936 4H17";

const MASK_ID = "round-outlined-radius-2-stroke-2-IconThumbsDown-_R_b_";

const GLYPH_SIZE = 'width="100%" height="100%" ';

const glyphOf = (ink = "#fff"): string =>
  `<svg aria-hidden="true" ${GLYPH_SIZE}viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><mask id="${MASK_ID}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#000"></rect><g fill="none" style="color:${ink}"><path d="${THUMBS_DOWN}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path></g></mask><rect width="24" height="24" fill="currentColor" mask="url(#${MASK_ID})"></rect></svg>`;

const THUMBS_BUTTON =
  'type="button" id="t" aria-label="No" aria-pressed="false" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;padding:4px 0;border:0;background:none;color:#bfbfbf"';

const mintlify = (
  color: string,
  {
    href = "#mi-central-1-ThumbsDown",
    ink = "#fff",
    css = "",
  }: { href?: string; ink?: string; css?: string } = {}
): string =>
  page(
    `${css}<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><symbol id="mi-central-1-ThumbsDown" overflow="visible">${glyphOf(ink)}</symbol></svg><button ${THUMBS_BUTTON}><svg aria-hidden="true" width="18" height="18" style="width:16px;height:16px;color:${color}"><use href="${href}"></use></svg></button>`,
    "#101010"
  );

const inlined = (color: string, ink = "#fff"): string =>
  page(
    `<button ${THUMBS_BUTTON}>${glyphOf(ink)
      .replace(GLYPH_SIZE, 'width="16" height="16" ')
      .replace(
        "overflow:visible",
        `overflow:visible;color:${color}`
      )}</button>`,
    "#101010"
  );

const OFF_CANVAS: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: `<nav style="position:fixed;top:0;left:0;width:280px;height:200px;transform:translateX(-100%);background:#fff"><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc">${STROKE}</button></nav>`,
    name: "close button of an off-canvas drawer parked left of the page",
    why: "no scroll brings the closed drawer into view, so its icon is never seen",
  },
];

const SPRITES: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: mintlify("rgb(105,105,105)"),
    name: "mintlify thumbs-down sprite in gray on near black",
    why: "the symbol paints currentColor through a white mask, so the ink is the button gray: 3.47:1",
  },
  {
    expect: { "#t": "none" },
    html: mintlify("rgb(105,105,105)", {
      css: "<style>img,svg,video{display:block;vertical-align:middle}::placeholder{color:currentcolor}.\\[\\&_li\\>\\*\\]\\:text-text-main-base li>*{color:#444}</style>",
    }),
    name: "mintlify sprite under the page's tailwind rules",
    why: "preflight sets display on svg, and the rules that set color target placeholders or list items, none of which can recolor the symbol",
  },
  {
    expect: { "#t": "certain" },
    html: mintlify("#444"),
    name: "mintlify thumbs-down sprite in dark gray on near black",
    why: "the same sprite in #444 on #101010 is 1.95:1",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", { href: "/icons.svg#mi-central-1-ThumbsDown" }),
    name: "mintlify icon from an external sprite file",
    why: "the file is not in the page, so its colors can't be read",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#767676"><svg width="16" height="16" fill="currentColor"><use href="/icons.svg#close"/></svg></button>`
    ),
    name: "gray icon from an external sprite file",
    why: "the use fills with currentColor at 4.5:1, so it stays quiet as it did before sprites were read",
  },
  {
    expect: { "#t": "certain" },
    html: mintlify("#444").replace("<use href=", "<use xlink:href="),
    name: "mintlify sprite linked through xlink:href in dark gray",
    why: "older markup links the symbol the same way: 1.95:1",
  },
  {
    expect: { "#t": "certain" },
    html: mintlify("#444", { ink: "white" }),
    name: "mintlify sprite whose mask names its color",
    why: "a named white mask shows the fill as it is: 1.95:1",
  },
  {
    expect: { "#t": "certain" },
    html: mintlify("#444", {
      css: "<style>.mi-ink{color:#fff}</style>",
    }).replace(
      '<g fill="none" style="color:#fff">',
      '<g fill="none" class="mi-ink">'
    ),
    name: "mintlify sprite whose mask takes its color from a class",
    why: "a class matches the copy as it matches the symbol, so the mask is white and the fill shows as it is: 1.95:1",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", {
      css: "<style>.mi-ink{color:inherit}</style>",
    }).replace(
      '<g fill="none" style="color:#fff">',
      '<g fill="none" class="mi-ink">'
    ),
    name: "mintlify sprite whose mask class inherits its color",
    why: "the copy inherits from the use, not from the symbol, so the mask's shade is unknown",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", {
      css: "<style>.mi-ink{color:#fff}g.mi-ink{color:#000}</style>",
    }).replace(
      '<g fill="none" style="color:#fff">',
      '<g fill="none" class="mi-ink">'
    ),
    name: "mintlify sprite whose mask classes set two colors",
    why: "specificity picks one of the two colors and is not read here, so the mask's shade is unknown",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", {
      css: "<style>symbol:only-child rect{fill:#fff}</style>",
    }).replace(
      '<symbol id="mi-central-1-ThumbsDown"',
      '<symbol id="mi-central-1-Search" overflow="visible"></symbol><symbol id="mi-central-1-ThumbsDown"'
    ),
    name: "mintlify sprite under a rule that only the copy matches",
    why: "the copied symbol is an only child in Chromium and Firefox but not in the page, so the fill is unknown",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444").replace(
      'fill="currentColor" mask=',
      'fill="currentColor" style="mix-blend-mode:difference" mask='
    ),
    name: "mintlify sprite that blends with the page",
    why: "a blend mode mixes the fill with what is behind it",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444").replace(
      'stroke="currentColor"',
      'stroke="url(#mi-fade)"'
    ),
    name: "mintlify sprite whose mask strokes the glyph with a url paint",
    why: "the mask stroke is a paint server, so the share of fill it lets through is unknown",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24"><g color="#fff">${PATH}</g></symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite whose symbol sets its own color",
    why: "the inherited currentColor fill may resolve to the symbol's color, so the ink is unknown",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>svg>path{fill:#000}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under a rule for paths that are children of an svg",
    why: "the copy keeps the symbol tag and the symbol is not an svg, so no browser applies svg>path and the path stays #ccc: 1.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>svg:not([width]){color:#000}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under an svg rule that the symbol does not match",
    why: "the copy keeps the symbol tag, so svg:not([width]) reaches neither the symbol nor its copy and the icon stays #ccc: 1.6:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>svg path{fill:#ccc}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#333"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite whose paths a rule through the sprite svg fills",
    why: "WebKit matches the symbol in place and fills it #ccc, while Chromium and Firefox match the copy, which has no svg above it, and keep #333",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>symbol:hover path{fill:#000}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under a hover rule on the symbol",
    why: "whether the symbol counts as hovered is not read, so its fill is unknown",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>.list>:empty{display:none}.list>:nth-child(2),.row:has(.x:not(:empty)) path{opacity:0}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "faint sprite on a page with positional rules for other elements",
    why: "neither the symbol nor its copy sits in .list or .row, so the icon stays #ccc: 1.6:1",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<style>.list>:empty{display:none}.list>:nth-child(2){color:#ccc}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#333"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "dark sprite on a page with positional rules for other elements",
    why: "the rules reach neither the symbol nor its copy, so the icon stays #333: 12.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>@media print{path{fill:#000}}@layer base{@media (min-width:1px){.other path{fill:#000}}}@supports (display:nope){path{fill:#000}}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "faint sprite under print and unsupported rules",
    why: "rules in blocks that don't hold now paint nothing, so the icon stays #ccc: 1.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>.list{path{fill:#000}&:hover path{fill:#000}}@scope (.list){:scope{color:#000}path{fill:#000}}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "faint sprite outside a nested and a scoped rule",
    why: "the symbol and its copy have no .list above them, so the icon stays #ccc: 1.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>@layer base{path:first-child{fill:#ccc}}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#333"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite whose path a positional rule in a layer fills",
    why: "the path is the first child in the symbol and in its copy, so every browser fills it #ccc: 1.6:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>path:nth-child(1):hover{fill:#000}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under a positional rule that also needs hover",
    why: "whether the path counts as hovered is not read, so its fill is unknown",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<style>symbol path{fill:#000}</style><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under a rule that names the symbol",
    why: "symbol path matches the symbol and its copy alike, so every browser fills it black: 21:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>.sprite path{fill:#000}</style><svg class="sprite" style="display:none"><symbol id="i-close" viewBox="0 0 24 24">${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite under a rule through the sprite's class",
    why: "only WebKit matches the symbol in place and fills it black; Chromium and Firefox keep the #ccc of the copy",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24"><image href="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="24" height="24"/>${PATH}</symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button>`
    ),
    name: "sprite whose symbol holds an image next to its path",
    why: "the image's pixels are not read, so the faint path may not be all that shows",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><image href="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="24" height="24"/>${PATH}</svg></button>`
    ),
    name: "inline icon that holds an image next to its path",
    why: "image content can't be measured, so the icon is left alone as an img would be",
  },
  {
    expect: { "#t": "certain" },
    html: mintlify("#444", { css: "<style>svg{fill:currentColor}</style>" }),
    name: "mintlify sprite under an svg fill reset",
    why: "with or without the reset on the copied symbol, the fill is the use's #444: 1.95:1",
  },
  {
    expect: { "#t": "none" },
    html: mintlify("rgb(105,105,105)", {
      css: "<style>svg{fill:currentColor}</style>",
    }),
    name: "gray mintlify sprite under an svg fill reset",
    why: "the reset keeps the fill on the use's gray, 3.47:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="color:#fff"><svg style="display:none"><symbol id="i-close" viewBox="0 0 24 24"><g color="#fff">${PATH}</g></symbol></svg><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#444"><svg width="16" height="16" fill="currentColor"><use href="#i-close"/></svg></button></div>`,
      "#101010"
    ),
    name: "sprite on a dark page whose symbol sets the page's text color",
    why: "the copy fills with the symbol's white or the button's dark gray depending on how currentColor inherits, so the ink is unknown",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button type="button">Save</button><button type="button" id="t" aria-label="Close" style="${ICON_BUTTON}color:#ccc">${STROKE}</button>`
    ),
    name: "faint close icon after a text button",
    why: "the text button is left out and the icon beside it still fails at 1.6:1",
  },
  {
    expect: { "#t": "review" },
    html: iconButton(
      "color:#ccc",
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><marker id="arrow-head" markerWidth="8" markerHeight="8" refX="4" refY="4"><path d="M0 0 8 4 0 8z" fill="#000"/></marker><path d="M4 12h14" marker-end="url(#arrow-head)"/></svg>'
    ),
    name: "arrow icon whose head is a marker",
    why: "the marker paints its own color, so the icon isn't one color",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", { href: "#mi-central-1-Missing" }),
    name: "mintlify icon pointing at a missing symbol",
    why: "nothing to read, so the colors are unknown",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", { ink: "#808080" }),
    name: "mintlify sprite whose mask draws in gray",
    why: "a gray mask lets only part of the color through",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444", {
      css: "<style>#mi-central-1-ThumbsDown rect{fill:#fff}</style>",
    }),
    name: "mintlify sprite restyled by a page rule",
    why: "browsers disagree on whether the rule reaches the copy, so the color is unknown",
  },
  {
    expect: { "#t": "review" },
    html: mintlify("#444").replace(
      'fill="currentColor" mask=',
      'style="fill:var(--icon-fill,#444)" mask='
    ),
    name: "mintlify sprite filled from a custom property",
    why: "the variable resolves in the copy, not where the symbol is written, so the fill is unknown",
  },
  {
    expect: { "#t": "certain" },
    html: inlined("#444"),
    name: "mintlify masked icon inlined in dark gray",
    why: "the white mask shows the fill as it is: 1.95:1",
  },
  {
    expect: { "#t": "review" },
    html: inlined("#444", "#808080"),
    name: "mintlify masked icon inlined with a gray mask",
    why: "the mask lets only part of the fill through",
  },
];

const pseudoBox = (before: string, after = "content:none", own = ""): string =>
  page(
    `<style>#t{position:relative;display:block;width:20px;height:20px;${own}}#t::before{content:"";position:absolute;inset:0;${before}}#t::after{${after}}</style><span role="checkbox" id="t" tabindex="0" aria-checked="false" aria-label="Pack"></span>`
  );

const CHECK =
  '<svg width="9" height="9" viewBox="0 0 9 9" fill="#fff" style="position:absolute"><path d="M8 1 4 8 1 5l1-1 2 2 3-6z"></path></svg>';

const flowBox = (before: string, inside = ""): string =>
  page(
    `<style>#t{all:unset;display:flex;align-items:center;justify-content:center;position:relative;width:16px;height:20px}#t::before{content:"";display:block;width:16px;height:16px;border-radius:4px;${before}}</style><button role="checkbox" id="t" aria-checked="${String(inside !== "")}" aria-label="Pack">${inside}</button>`
  );

const dottedSwitch = (dot: string): string =>
  page(
    `<style>#t{all:unset;display:block;position:relative;width:38px;height:20px;border-radius:32px;background:#dee2e6}#t span{position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff}#t span::before{content:"";position:absolute;inset:0;background:radial-gradient(closest-side, ${dot} calc(40% - .5px), transparent calc(40% + .5px))}</style><button role="switch" id="t" aria-checked="false" aria-label="Pack"><span></span></button>`
  );

const slidSwitch = (place: string, start = "#3e63dd 40%"): string =>
  page(
    `<style>#t{all:unset;display:inline-flex;align-items:center;position:relative;height:20px}#t::before{content:"";display:block;width:35px;height:20px;border-radius:9999px;background:linear-gradient(to right, ${start}, rgba(0,0,0,0) 60%) ${place} / 90px 100% no-repeat rgba(0,0,51,.06);box-shadow:inset 0 0 0 1px rgba(0,9,50,.12)}#t span{position:absolute;left:1px;width:18px;height:18px;border-radius:50%;background:#fff}</style><button role="switch" id="t" aria-checked="${String(place === "0%")}" aria-label="Pack"><span></span></button>`
  );

const DRAWN_BOXES: readonly EdgeCase[] = [
  {
    expect: { "#t": "certain" },
    html: pseudoBox("background:rgba(0,0,0,.35)"),
    name: "a box drawn by one see-through pseudo-element",
    why: "nothing else paints over it: #a6a6a6 on white, 2.44:1",
  },
  {
    expect: { "#t": "review" },
    html: pseudoBox(
      "background:rgba(0,0,0,.35)",
      'content:"";position:absolute;inset:0;background:rgba(0,0,0,.35)'
    ),
    name: "two see-through pseudo-elements on top of each other",
    why: "together they paint #6c6c6c, 5.3:1, darker than each of them alone",
  },
  {
    expect: { "#t": "certain" },
    html: pseudoBox(
      "border:1px solid #ccc",
      'content:"";position:absolute;inset:4px;background:#bbb'
    ),
    name: "a box and a mark drawn by two solid pseudo-elements",
    why: "neither reaches 3:1: 1.6:1 and 1.92:1",
  },
  {
    expect: { "#t": "certain" },
    html: pseudoBox(
      "inset:4px;background:#111;display:none",
      "content:none",
      "border:1px solid #ccc;"
    ),
    name: "a check mark that is not displayed",
    why: "only the border is on screen, 1.6:1",
  },
  {
    expect: { "#t": "certain" },
    html: pseudoBox(
      "inset:4px;background:#111;visibility:hidden",
      "content:none",
      "border:1px solid #ccc;"
    ),
    name: "a check mark with visibility: hidden",
    why: "only the border is on screen, 1.6:1",
  },
  {
    expect: { "#t": "review" },
    html: pseudoBox(
      "border:2px solid #ccc;border-image:linear-gradient(#000,#000) 1"
    ),
    name: "a border image on the box",
    why: "the image paints over the border color",
  },
  {
    expect: { "#t": "certain" },
    html: pseudoBox(
      "inset:0;box-shadow:0 1px rgba(0,0,0,.04)",
      "content:none",
      "border:1px solid #e5e5e5;background:#fff;"
    ),
    name: "coss.com checkbox whose pseudo-element only adds a soft shadow",
    why: "the border is 1.25:1 and the shadow is fainter still",
  },
  {
    expect: { "#t": "certain" },
    html: `${pseudoBox("inset:0", "content:none", "border:1px solid #e5e5e5;background:#fff;")}<style>.g::before,.g::after{content:"";position:absolute;top:0;bottom:0;width:1px;background:#ddd}.g::before{left:-3px}.g::after{right:-3px}</style><div class="g" style="position:absolute;inset:0;z-index:45;pointer-events:none"></div>`,
    name: "coss.com checkbox on a page with guide lines in a layer above",
    why: "the layer paints nothing but two lines far from the box",
  },
  {
    expect: { "#t": "certain" },
    html: flowBox(
      "background:rgba(255,255,255,.85);box-shadow:rgba(0,6,46,.196) 0 0 0 1px inset"
    ),
    name: "radix themes checkbox drawn by a pseudo-element in the flow",
    why: "the ring is 1.5:1 on white and the host paints nothing",
  },
  {
    expect: { "#t": "review" },
    html: flowBox(
      "background:rgba(255,255,255,.85);box-shadow:rgba(0,6,46,.196) 0 0 0 1px inset;margin-left:30px"
    ),
    name: "a pseudo-element pushed out of the checkbox by a margin",
    why: "it lies over whatever is beside the box",
  },
  {
    expect: { "#t": "none" },
    html: flowBox("background:#3e63dd", CHECK),
    name: "radix themes checked checkbox with a white check on a blue fill",
    why: "the fill is 5.1:1 on the page and the check 5.1:1 on the fill",
  },
  {
    expect: { "#t": "review" },
    html: flowBox("background:#3e63dd", CHECK.replace("#fff", "#30a46c")),
    name: "a green check on a blue pseudo-element",
    why: "the box is clear, but the check barely shows on it",
  },
  {
    expect: { "#t": "review" },
    html: flowBox("background:#ffe629", CHECK),
    name: "a white check on a yellow pseudo-element",
    why: "neither the box nor the check reaches 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: flowBox("width:0;height:0;background:#3e63dd", CHECK),
    name: "a white check beside a pseudo-element without a size",
    why: "nothing covers the white page under the white check",
  },
  {
    expect: { "#t": "review" },
    html: pseudoBox("background:#3e63dd").replace(
      ' aria-checked="false" aria-label="Pack">',
      ` aria-checked="true" aria-label="Pack">${CHECK.replace(' style="position:absolute"', "")}`
    ),
    name: "a check that lies under the fill of a pseudo-element",
    why: "the absolute fill paints over the static check and hides it",
  },
  {
    expect: { "#t": "review" },
    html: pseudoBox(
      "backdrop-filter:brightness(.4)",
      "content:none",
      "border:1px solid #ddd;"
    ),
    name: "a pseudo-element that darkens the box through a backdrop filter",
    why: "the box paints #666, 5.7:1, which no color of its own tells",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;position:relative;width:24px;height:24px}#t svg{position:absolute;inset:0;width:24px;height:24px}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><svg viewBox="0 0 24 24" fill="#e2e1de" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg><svg viewBox="0 0 24 24" fill="#eb5e41" style="clip-path:inset(0)"><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg></button>`
    ),
    name: "ark-ui.com star with a dark star over a pale one",
    why: "the star on top is 3.6:1 on white",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;position:relative;width:24px;height:24px}#t svg{position:absolute;inset:0;width:24px;height:24px}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><svg viewBox="0 0 24 24" fill="#e2e1de" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg><svg viewBox="0 0 24 24" fill="#eb5e41" style="clip-path:inset(0 100% 0 0)"><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg></button>`
    ),
    name: "a star whose dark copy is cut in half",
    why: "half of the star shows the pale copy",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;position:relative;width:24px;height:24px}#t svg{position:absolute;inset:0;width:24px;height:24px}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><svg viewBox="0 0 24 24" fill="#eb5e41" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg><svg viewBox="0 0 24 24" fill="#e2e1de" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg></button>`
    ),
    name: "a pale star over a dark one",
    why: "the star on top is 1.31:1 and hides the dark one",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;position:relative;width:24px;height:24px}#t svg{position:absolute;inset:0;width:24px;height:24px}#t{background:#f5f5f5}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><svg viewBox="0 0 24 24" fill="#5f5f5f" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg></button>`
    ),
    name: "bits-ui.com toolbar radio with a pale fill and a dark icon",
    why: "the icon is 5.7:1 on the fill, which is enough to find the control",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;position:relative;width:24px;height:24px}#t svg{position:absolute;inset:0;width:24px;height:24px}#t{background:#f5f5f5}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><svg viewBox="0 0 24 24" fill="#ccc" style=""><path d="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z"></path></svg></button>`
    ),
    name: "a radio with a pale fill and a pale icon",
    why: "neither the fill nor the icon reaches 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;}#t>div{box-sizing:border-box;display:flex;width:16px;height:16px;border-radius:99px;border:1px solid #d1d5db;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05)}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><div></div></button>`
    ),
    name: "tremor.so radio whose only child draws the circle",
    why: "the ring #d1d5db is 1.47:1 on white and nothing else is drawn",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;}#t>div{box-sizing:border-box;display:flex;width:16px;height:16px;border-radius:99px;border:1px solid #6b7280;background:#fff}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><div></div></button>`
    ),
    name: "a radio whose only child draws a dark circle",
    why: "the ring #6b7280 is 4.8:1 on white",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<style>#t{all:unset;display:inline-flex;padding:4px;background:#f3f4f6;}#t>div{box-sizing:border-box;display:flex;width:16px;height:16px;border-radius:99px;border:1px solid #d1d5db;background:#fff}</style><button role="radio" id="t" aria-checked="false" aria-label="Pack"><div></div></button>`
    ),
    name: "a radio with a pale circle in a larger pale box",
    why: "the box, the ring and the fill all stay under 3:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<style>#t{all:unset;display:inline-flex;position:relative;width:40px;height:22px;border-radius:99px;background:#aaa}#t::after{content:"";position:absolute;inset:0;border-radius:99px;background:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.4))}</style><button role="switch" id="t" aria-checked="false" aria-label="Pack"></button>'
    ),
    name: "a see-through dark gradient over a gray track",
    why: "together they paint #6f6f6f to #666, which no color of its own tells",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<style>#t{all:unset;display:inline-flex;position:relative;width:40px;height:22px;border-radius:99px;background:#aaa}#t::after{content:"";position:absolute;inset:0;border-radius:99px;background:rgba(0,0,0,.4)}</style><button role="switch" id="t" aria-checked="false" aria-label="Pack"></button>'
    ),
    name: "a see-through dark fill over a gray track",
    why: "together they paint #666, which no color of its own tells",
  },
  {
    expect: { "#t": "none" },
    html: slidSwitch("0%"),
    name: "radix themes switch turned on, which shows the solid start of a wide gradient",
    why: "the track is #3e63dd, 5.1:1 on the page",
  },
  {
    expect: { "#t": "certain" },
    html: slidSwitch("100%"),
    name: "radix themes switch turned off, which shows the clear end of a wide gradient",
    why: "the track is 1.1:1, its ring 1.4:1 and the thumb is white on white",
  },
  {
    expect: { "#t": "review" },
    html: slidSwitch("50%"),
    name: "a wide gradient in a switch stopped halfway",
    why: "the track shows the blend between both ends",
  },
  {
    expect: { "#t": "certain" },
    html: dottedSwitch("#dee2e6"),
    name: "mantine switch whose thumb draws a dot in the color of the track",
    why: "the dot is a gradient, and its strongest tone is 1.3:1 on the thumb",
  },
  {
    expect: { "#t": "review" },
    html: dottedSwitch("#444"),
    name: "a switch whose thumb draws a dark dot with a gradient",
    why: "the dot is 9.7:1 and may be enough to find the switch",
  },
];

const FACES: EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(
      `<div role="radiogroup" aria-label="Theme"><input type="radio" id="t" name="theme" style="appearance:none;position:absolute;width:1px;height:1px;margin:-1px;opacity:0"><label for="t" style="display:inline-block;width:32px;height:32px;box-sizing:border-box;border:1px solid #eee;border-radius:16px"><span style="display:block;color:#222">${SOLID}</span></label></div>`
    ),
    name: "turbo.build theme switch, a radio drawn as a dark icon in a faint ring",
    why: "the icon marks the radio, the ring only decorates it",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}position:relative;color:#fafafa"><span style="position:absolute;inset:0;background:#14191e"></span><span style="position:relative">${SOLID}</span></a>`
    ),
    name: "remote.com arrow over a face painted by a sibling span",
    why: "the icon sits on the dark span, 17:1",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}position:relative;color:#fafafa"><span style="position:absolute;inset:0;background:rgba(0,0,0,0.3)"></span><span style="position:relative">${SOLID}</span></a>`
    ),
    name: "an arrow over a see-through face painted by a sibling span",
    why: "what shows through the face is not read, so a person should look",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}position:relative;color:#fafafa"><span style="position:absolute;inset:0;background:#eee"></span><span style="position:relative">${SOLID}</span></a>`
    ),
    name: "an arrow over a light face painted by a sibling span",
    why: "faint on the span too, but the order of the two is not proven",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div style="opacity:.01"><a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}color:#232121">${SOLID}</a></div>`
    ),
    name: "a dark icon in a section that waits to slide in at 1% opacity (trustz.app)",
    why: "nobody sees the icon yet, and it is dark on white once the section shows",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="opacity:.1"><a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}color:#232121">${SOLID}</a></div>`
    ),
    name: "a dark icon in a section at 10% opacity",
    why: "the section may still be fading in, like the text beside the icon",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="opacity:.1"><a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}color:#ddd">${SOLID}</a></div>`
    ),
    name: "a faint icon in a section at 10% opacity",
    why: "the icon is 1.4:1 once the section shows too",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<div style="opacity: 0.9;"><a href="/x" id="t" aria-label="Save" style="${ICON_BUTTON}color:#ccc">${SOLID}</a></div>`
    ),
    name: "a faint icon a script keeps at 90% opacity (crocs.cl)",
    why: "it stays under 3:1 at full opacity too",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<div style="opacity: 0.9;"><a href="/x" id="t" aria-label="Save" style="${ICON_BUTTON}color:#8f8f8f">${SOLID}</a></div>`
    ),
    name: "an icon that passes only once its section is fully shown",
    why: "a script sets the opacity and may still raise it",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<label style="display:flex"><span style="position:absolute;opacity:0"><input type="checkbox" id="t"></span><span style="width:18px;height:18px;border:1px solid #ddd"></span><span>Remember me</span></label>`
    ),
    name: "a faint box beside a checkbox whose wrapper is invisible",
    why: "the person sees the box, not the wrapper",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}color:#232121;opacity:.3">${SOLID}</a>`
    ),
    name: "a dark icon on a link that is dimmed to 30%",
    why: "the link itself is dimmed and works, so its icon is 1.9:1 for good",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;inset:0;opacity:0.08"><span style="position:absolute;inset:0;background:#000"></span></span>${SOLID}</button>`
    ),
    name: "a faint icon under a Material state layer at 8%",
    why: "the black layer barely shows, so it is no dark face",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;inset:0;background:#000"></span><span style="position:relative;display:inline-block;background:#fff">${SOLID}</span></button>`
    ),
    name: "a faint icon on its own white chip over a dark face",
    why: "the white chip paints over the dark face",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>.chip{position:relative;z-index:0;display:block}.chip::before{content:"";position:absolute;inset:0;z-index:-1;background:#fff}</style><button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;inset:0;background:#000"></span><span class="chip">${SOLID}</span></button>`
    ),
    name: "a faint icon on a white chip that a pseudo-element paints over a dark face",
    why: "the chip lies between the icon and the dark face, and its box is not read",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<style>.face::before{content:"";position:absolute;inset:0;background:#fff}</style><button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;inset:0;background:#000"></span><span class="face" style="position:absolute;inset:0"></span><span style="position:relative">${SOLID}</span></button>`
    ),
    name: "a faint icon over a white face that a pseudo-element of an empty span paints",
    why: "the white face hides the dark one under the icon",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;left:0;top:0;bottom:0;width:0;overflow:hidden"><span style="display:block;width:40px;height:40px;background:#000"></span></span>${SOLID}</button>`
    ),
    name: "a faint icon beside a hover wipe that is still closed",
    why: "the dark wipe has no width yet",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<button id="t" aria-label="Add" style="${ICON_BUTTON}position:relative;color:#ddd"><span style="position:absolute;inset:0;z-index:-1;background:#000"></span>${SOLID}</button>`
    ),
    name: "a faint icon with a dark span under the button's own fill",
    why: "the span may lie under the button, so it is no face",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      `<a href="/x" id="t" aria-label="Next" style="${ICON_BUTTON}position:relative;color:#ddd">${SOLID}<span style="position:absolute;left:100%;top:0;width:8px;height:8px;background:#14191e"></span></a>`
    ),
    name: "a faint arrow with a dark dot beside it",
    why: "the dot does not reach the icon",
  },
  {
    expect: { "#t": "review" },
    html: page(
      `<a href="https://jfrog.com/" id="t" aria-label="JFrog" style="${ICON_BUTTON}color:#ddd">${SOLID}</a>`
    ),
    name: "jenkins.io sponsor icon that links to another site's home page",
    why: "1.4.11 exempts logos, and a link to a home page is likely one",
  },
  {
    expect: {
      "#clear": "none",
      "#faint": "certain",
      "#gone": "none",
      "#half": "review",
      "#shut": "none",
      "#tinted": "review",
    },
    html: page(
      `<style>
        button { border: 0; background: none; color: #ccc; font-size: 16px }
        button::before { content: "\\E001"; padding: 4px }
        #clear::before { background: #000; color: #fff }
        #faint::before { background: #fff }
        #gone::before { visibility: hidden }
        #half { opacity: 0.5 }
        #half::before { background: #1a73e8; color: #fff }
        #shut::before { opacity: 0 }
        #tinted::before { background: linear-gradient(#000, #fff) }
      </style>
      <button id="clear" aria-label="Close"></button>
      <button id="faint" aria-label="Open"></button>
      <button id="gone" aria-label="Next"></button>
      <button id="half" aria-label="Play"></button>
      <button id="shut" aria-label="Back"></button>
      <button id="tinted" aria-label="More"></button>`
    ),
    name: "icon font glyphs on a plate of their own pseudo-element, and hidden ones",
    why: "a glyph is judged against the plate it sits on, and one nobody sees is not judged",
  },
  {
    expect: { "#t": "review" },
    html: page(
      '<button id="t" aria-label="Add to bookmarks" style="border:0;background:#fff;padding:12px"><i aria-hidden="true" style="font:14px flowbite;-webkit-text-fill-color:#fff;-webkit-text-stroke:0.3px #000">&#xe03f;</i></button>'
    ),
    name: "eden.co.uk: a white icon font glyph with a black outline",
    why: "the outline draws the shape, so the white fill alone proves nothing",
  },
  {
    expect: {
      "#bare": "review",
      "#broken": "review",
      "#clipped": "review",
      "#edge": "review",
      "#padded": "review",
      "#pale": "review",
      "#painted": "review",
      "#sprite": "review",
      "#t": "none",
      "#thin": "review",
    },
    html: page(
      [
        ["t", "#161616", 'stroke-width="2"'],
        ["pale", "#ccc", 'stroke-width="2"'],
        ["thin", "#161616", 'stroke-width="0.8"'],
        ["broken", "#161616", 'stroke-width="2" stroke-dasharray="2 6"'],
        [
          "bare",
          "#161616",
          'stroke-width="2"',
          '<path d="M10 10h6" fill="none" stroke="#fff" stroke-width="2"/>',
        ],
      ]
        .map(
          ([id, ink, line, more = ""]) =>
            `<button id="${id}" aria-label="Add to favorites" style="border:0;background:none;padding:16px"><svg viewBox="0 0 32 32" width="20" height="20" style="display:block"><path fill="#fff" stroke="${ink}" ${line} d="M16 28.76 4.23 17A7.61 7.61 0 0 1 9.6 4 7.52 7.52 0 0 1 15 6.23l1 1 1-1A7.61 7.61 0 0 1 27.77 17Z"/>${more}</svg></button>`
        )
        .join("") +
        [
          [
            "edge",
            '<svg viewBox="0 0 20 20" width="20" height="20"><circle cx="10" cy="10" r="10" fill="#fff" stroke="#161616"/></svg>',
          ],
          [
            "padded",
            '<svg viewBox="0 0 20 20" width="20" height="20" style="padding:2px;box-sizing:content-box"><circle cx="10" cy="10" r="10" fill="#fff" stroke="#161616"/></svg>',
          ],
          [
            "painted",
            '<svg viewBox="0 0 20 20" width="20" height="20"><circle cx="10" cy="10" r="8" fill="#fff" stroke="#161616" stroke-width="1.2" paint-order="stroke"/></svg>',
          ],
          [
            "clipped",
            '<svg viewBox="0 0 20 20" width="20" height="20"><clipPath id="rim-cut"><circle cx="10" cy="10" r="6"/></clipPath><circle cx="10" cy="10" r="8" fill="#fff" stroke="#161616" stroke-width="2" clip-path="url(#rim-cut)"/></svg>',
          ],
          [
            "sprite",
            '<svg style="position:absolute" width="0" height="0"><symbol id="rim-dot" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#fff" stroke="#161616" stroke-width="1.5"/></symbol></svg><svg width="16" height="16"><use href="#rim-dot"/></svg>',
          ],
        ]
          .map(
            ([id, art]) =>
              `<button id="${id}" aria-label="Open" style="border:0;background:none;padding:16px">${art}</button>`
          )
          .join(""),
      "#f0f0f0"
    ),
    name: "xxl.no: a white heart inside a dark line",
    why: "WCAG 1.4.11: a solid line of 1 px or more that stands out from the page draws the whole shape",
  },
  {
    expect: { "#t": "certain" },
    html: page(
      '<button id="t" aria-label="Add to bookmarks" style="border:0;background:#fff;padding:12px"><i aria-hidden="true" style="font:14px flowbite;color:#fff;-webkit-text-stroke:0.3px color(srgb 1 1 1)">&#xe03f;</i></button>'
    ),
    name: "icon font glyph outlined in its own color",
    why: "the outline is as white as the button",
  },
];

const TICK = "M1.73,12.91 8.1,19.28 22.79,4.59";

const quasar = (
  frame: string,
  {
    around = "#f8ecee",
    checked = false,
    ink = "#fff",
    line = "stroke-dasharray:29.78334;stroke-dashoffset:29.78334",
  } = {}
): string =>
  page(
    `<div id="t" role="checkbox" tabindex="0" aria-checked="${String(checked)}" aria-label="Enable discount" style="display:inline-flex"><div aria-hidden="true" style="position:relative;width:27px;height:27px"><div style="position:absolute;inset:0;box-sizing:border-box;overflow:hidden;border-radius:2px;${frame}"><svg viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%;color:${ink}"><path fill="none" stroke="currentColor" stroke-width="3.12" d="${TICK}" style="${line}"/><path fill="currentColor" d="M4,14H20V10H4" style="transform:scale(0)"/></svg></div></div></div>`,
    around
  );

const ringed = (line: string, beside = ""): string =>
  `<span id="t" role="checkbox" tabindex="0" aria-checked="false" aria-label="Pack" style="position:relative;display:inline-block;width:20px;height:20px"><span style="position:absolute;inset:0;border:2px solid ${line};border-radius:3px"></span>${beside}<svg viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%"><path fill="none" stroke="#fff" stroke-width="3" d="${TICK}" style="stroke-dasharray:29.78334;stroke-dashoffset:29.78334"/></svg></span>`;

const WRAPPED: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: quasar("border:2px solid #af1e2d;background:#fff"),
    name: "Quasar checkbox framed by a wrapper of its hidden tick (rarecarat.com)",
    why: "the wrapper's border is 6:1 against the card, the white tick is dashed away until it is checked",
  },
  {
    expect: { "#t": "none" },
    html: quasar("border:2px solid rgba(0,0,0,.54)", { around: "#fff" }),
    name: "Quasar checkbox with its default border",
    why: "the border is 4.6:1 on white, the tick shows only when checked",
  },
  {
    expect: { "#t": "none" },
    html: quasar("border:2px solid #af1e2d;background:#fff", { line: "" }),
    name: "framed checkbox with a tick in the color of its fill",
    why: "the border alone shows where the control is",
  },
  {
    expect: { "#t": "certain" },
    html: quasar("border:2px solid #ddd;background:#fff", { around: "#fff" }),
    name: "Quasar checkbox with a faint border",
    why: "the wrapper draws 1.36:1 and the hidden tick nothing",
  },
  {
    expect: { "#t": "review" },
    html: page(ringed("#ddd")),
    name: "checkbox with a faint ring beside its hidden tick",
    why: "the ring is 1.36:1 and nothing else shows, a person decides",
  },
  {
    expect: { "#t": "review" },
    html: page(
      ringed(
        "#ddd",
        '<span style="position:absolute;inset:0;background:#1976d2;transform:scale(0)"></span>'
      )
    ),
    name: "checkbox with a faint ring and a fill scaled to nothing until it is checked",
    why: "the fill does not show, so only the 1.36:1 ring is left",
  },
  {
    expect: { "#t": "review" },
    html: page(
      ringed(
        "#ddd",
        '<span style="position:absolute;inset:0;background:#1976d2;clip-path:inset(0 100% 0 0)"></span>'
      )
    ),
    name: "checkbox with a faint ring and a fill clipped away until it is checked",
    why: "the fill does not show, so only the 1.36:1 ring is left",
  },
  {
    expect: { "#t": "review" },
    html: page(
      ringed(
        "#ddd",
        '<span style="position:absolute;top:-2px;right:-2px;width:8px;height:8px;border-radius:50%;background:#c00"></span>'
      )
    ),
    name: "checkbox with a faint ring and a dot on its corner",
    why: "a dot does not show where the box is",
  },
  {
    expect: { "#t": "none" },
    html: page(ringed("#333")),
    name: "checkbox with a clear ring beside its hidden tick",
    why: "the ring is 12.6:1 and the tick is dashed away until it is checked",
  },
  {
    expect: { "#t": "certain" },
    html: quasar("background:#fff", { ink: "#ddd", line: "" }),
    name: "faint tick on a white wrapper",
    why: "the wrapper's fill is 1.14:1 on the card and the only line is 1.36:1",
  },
  {
    expect: { "#t": "review" },
    html: quasar("border:2px solid #af1e2d;background:#af1e2d", {
      checked: true,
      ink: "#c66",
      line: "stroke-dasharray:29.78334;stroke-dashoffset:0",
    }),
    name: "checked Quasar checkbox with a faint tick",
    why: "the box is clear, only the mark on it is faint",
  },
  {
    expect: { "#t": "none" },
    html: quasar("border:2px solid #af1e2d;background:#af1e2d", {
      checked: true,
      line: "stroke-dasharray:29.78334;stroke-dashoffset:0",
    }),
    name: "checked Quasar checkbox with a white tick",
    why: "the box and the mark both clear 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: quasar("", {
      ink: "#ddd",
      line: "stroke-dasharray:4 2;stroke-dashoffset:0",
    }),
    name: "checkbox drawn by a faint dashed line",
    why: "the dashes show, and nothing else draws the control",
  },
  {
    expect: { "#t": "certain" },
    html: quasar("", {
      ink: "#ddd",
      line: "stroke-dasharray:29.78334;stroke-dashoffset:12",
    }),
    name: "checkbox drawn by a faint line whose dash is half out",
    why: "a part of the line shows at 1.18:1",
  },
  {
    expect: { "#t": "certain" },
    html: quasar("", {
      ink: "#ddd",
      line: "stroke-dasharray:33;stroke-dashoffset:100%",
    }),
    name: "checkbox drawn by a faint line shifted by a share of its drawing",
    why: "100% is 24 units here, so 9 units of the dash still show",
  },
];

const onCode = (
  ink: string,
  block: string,
  { code = "npm i", wrap = "" }: { code?: string; wrap?: string } = {}
): string =>
  page(
    `<div style="position:relative;width:360px;${wrap}"><pre style="position:relative;margin:0;padding:16px;height:48px;box-sizing:border-box;border-radius:6px;font:14px/16px monospace;white-space:pre;color:#fff;${block}"><code>${code}</code></pre><div style="position:absolute;top:8px;right:8px"><button type="button" id="t" aria-label="Copy" style="${ICON_BUTTON}color:${ink}">${STROKE}</button></div></div>`
  );

const ON_BLOCKS: readonly EdgeCase[] = [
  {
    expect: { "#t": "none", "#u": "review" },
    html: page(
      `<style>.bar{position:relative;isolation:isolate;padding:12px}.bar::after{content:"";position:absolute;inset:0;z-index:-1;background-image:linear-gradient(rgb(113,44,249),rgba(113,44,249,.95))}</style><div class="bar"><button id="t" type="button" aria-label="Theme" style="${ICON_BUTTON}color:#fff">${SOLID}</button><button id="u" type="button" aria-label="Menu" style="${ICON_BUTTON}color:rgb(130,70,250)">${SOLID}</button></div>`
    ),
    name: "getbootstrap.com icons on a bar that paints its gradient through a pseudo-element",
    why: "white holds on every tone of the gradient, the purple one does not",
  },
  {
    expect: { "#t": "none" },
    html: onCode("#e4e4e7", "background:#1e1e1e"),
    name: "chakra copy button, a light icon on the dark code block beside it",
    why: "the icon lies on #1e1e1e, 13:1, not on the white page",
  },
  {
    expect: { "#t": "certain" },
    html: onCode("#3f3f46", "background:#1e1e1e"),
    name: "copy button, a dark icon on the dark code block beside it",
    why: "10:1 on the page behind both, 1.6:1 on the block the icon lies on",
  },
  {
    expect: { "#t": "none" },
    html: onCode("#e4e4e7", "background:#1e1e1e", { wrap: "overflow:hidden" }),
    name: "light icon on a code block, both in a clipped wrapper",
    why: "the wrapper holds the block and the button",
  },
  {
    expect: { "#t": "review" },
    html: onCode("#e4e4e7", "background:linear-gradient(#1e1e1e,#fff)"),
    name: "light icon on a code block with a gradient",
    why: "the block has no single color under the icon",
  },
  {
    expect: { "#t": "review" },
    html: onCode("#3f3f46", "background:#1e1e1e", {
      code: "npm install one two three four five six seven eight nine",
    }),
    name: "dark icon on a code block whose text runs under it",
    why: "the letters under the icon can change what is seen",
  },
  {
    expect: { "#t": "review" },
    html: onCode("#e4e4e7", "background:#1e1e1e;opacity:.5"),
    name: "light icon on a faded code block",
    why: "the block mixes with the page",
  },
  {
    expect: { "#t": "review" },
    html: onCode("#e4e4e7", "background:#1e1e1e;width:330px"),
    name: "light icon half on a code block",
    why: "the block ends under the icon",
  },
];

const star = (over: string): string =>
  page(
    `<div role="radiogroup" aria-label="Rating"><span role="radio" id="t" aria-checked="false" aria-label="1 star" tabindex="0" style="display:inline-block;width:16px;height:16px"><span style="position:relative;display:block;width:16px;height:16px">${[
      "#e4e4e7",
      over,
    ]
      .map(
        (ink) =>
          `<svg viewBox="0 0 24 24" aria-hidden="true" style="position:absolute;left:0;width:16px;height:16px;fill:${ink}"><path d="M12 2l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7z"/></svg>`
      )
      .join("")}</span></span></div>`
  );

const half = (id: string, at: number): string =>
  `<input type="radio" name="rate" id="${id}" aria-label="${id}" style="position:absolute;opacity:0;width:0;height:0;margin:0"><label for="${id}" style="position:${at === 0 ? "absolute" : "relative"};display:block;top:0;left:0"><div style="width:20px;height:20px${at === 0 ? ";clip-path:inset(0 100% 0 0)" : ""}"><svg viewBox="0 0 20 20" width="20" height="20" style="display:block"><path fill="#dee2e6" d="M10 1l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg></div></label>`;

const framed = (line: string, mark: string): string =>
  `<div style="background:#fafafc;padding:20px"><div role="checkbox" id="t" tabindex="0" aria-checked="false" aria-label="A" style="width:16px"><div style="position:relative;width:16px;height:16px;background:#fff;border-radius:2px"><div style="position:absolute;inset:1px"><svg width="7" height="7" viewBox="0 0 7 7" style="opacity:${mark}"><path d="M1 3l2 2 3-4" stroke="#333"/></svg></div><div style="position:absolute;inset:0;box-sizing:border-box;border:1px solid ${line};border-radius:2px"></div></div></div></div>`;

const nested = (line: string): string =>
  `<div style="background:#2f2f33;padding:20px"><div role="checkbox" id="t" tabindex="0" aria-checked="false" aria-label="A" style="width:16px"><div style="position:relative;width:16px;height:16px"><div style="position:absolute;inset:0"><div style="position:absolute;inset:1px"><svg width="7" height="7" viewBox="0 0 7 7" style="opacity:0"><path d="M1 3l2 2 3-4" stroke="#fff"/></svg></div><div style="position:absolute;inset:0;box-sizing:border-box;border:1px solid ${line};border-radius:2px"></div></div></div></div></div>`;

const emptyBox = (inner: string): string =>
  page(
    `<label style="position:relative;display:inline-flex;gap:10px"><input type="checkbox" id="t" style="position:absolute;opacity:0;width:1px;height:1px"><span aria-hidden="true" style="box-sizing:border-box;width:20px;height:20px;border:1px solid #d4d4d8;border-radius:4px;display:inline-flex">${inner}</span><span>Accept terms</span></label>`
  );

const DARK_TICK =
  '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 12l5 5L20 6" fill="none" stroke="#111"/></svg>';

const spectrumBox = (border: string, mark: string, after = ""): string =>
  page(
    `<style>.b{position:relative;display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px}.b::before{content:"";position:absolute;z-index:0;box-sizing:border-box;width:14px;height:14px;background:#fdfdfd;border:${border};border-radius:2px}.b::after{content:"";position:absolute;inset:0;${after}}</style><label style="position:relative;display:block"><input type="checkbox" checked id="t" style="position:absolute;margin:0;opacity:0;width:100px;height:30px"><span class="b"><i style="display:block;width:10px;height:10px;transform:scale(1)"><svg viewBox="0 0 24 24" width="10" height="10" style="display:block"><path d="M4 12l5 5L20 6" fill="none" stroke-width="4" stroke="${mark}"/></svg></i></span> Subscribe</label>`
  );

const BLANK_DRAWINGS: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(
      `<label><input type="checkbox" id="t" aria-label="Pick" style="position:absolute;opacity:0;width:1px;height:1px"><span style="display:block;width:20px;height:20px;border:1px solid #ddd;background:#fff"><span style="display:contents"><span style="display:block;box-sizing:border-box;width:20px;height:20px;border:2px solid #222"></span></span></span></label>`
    ),
    name: "dark box inside a wrapper with display contents",
    why: "the wrapper has no box, the one inside it is dark",
  },
  {
    expect: { "#t": "none", "#u": "none" },
    html: page(
      `<style>.off::after{content:"";display:none}.empty::before{content:""}</style>${[
        "t",
        "u",
      ]
        .map(
          (id) =>
            `<div role="checkbox" aria-checked="true" tabindex="0" id="${id}" aria-label="Pick" style="display:block;box-sizing:border-box;width:20px;height:20px;margin:8px;border:1px solid #ddd"><span class="${id === "t" ? "off" : "empty"}" style="display:contents"><span style="display:block;box-sizing:border-box;width:10px;height:10px;border:2px solid #222"></span></span></div>`
        )
        .join("")}`
    ),
    name: "dark box inside a display contents wrapper whose pseudo-element paints nothing",
    why: "a clearfix or a hidden pseudo-element adds no picture of its own",
  },
  {
    expect: { "#t": "none" },
    html: spectrumBox("7px solid #464646", "#fdfdfd"),
    name: "checked box filled by its own thick border (spectrum)",
    why: "the border covers the whole box, a white mark on #464646 is 9.2:1",
  },
  {
    expect: { "#t": "review" },
    html: spectrumBox("7px solid #464646", "#555"),
    name: "faint mark on a box filled by its own thick border",
    why: "the mark is 1.27:1 against the border",
  },
  {
    expect: { "#t": "review" },
    html: spectrumBox("2px solid #464646", "#fdfdfd"),
    name: "white mark on a white box with a thin dark border",
    why: "the border does not reach the mark",
  },
  {
    expect: { "#t": "review" },
    html: spectrumBox("7px solid #464646", "#fdfdfd", "background:#fdfdfd"),
    name: "white mark on a box that a second pseudo-element paints over",
    why: "the ::after covers the border",
  },
  {
    expect: { "#t": "certain" },
    html: star("transparent"),
    name: "chakra rating star with a see-through star over a faint one",
    why: "only the #e4e4e7 star shows, 1.3:1",
  },
  {
    expect: { "#t": "none" },
    html: star("#18181b"),
    name: "chakra rating star with a dark star over the same faint one",
    why: "the dark star hides the faint one, 17:1",
  },
  {
    expect: { "#t": "certain" },
    html: star("#fde047"),
    name: "chakra rating star with a yellow star over the same faint one",
    why: "the yellow star hides the faint one, 1.3:1",
  },
  {
    expect: { "#t": "review" },
    html: star("#18181b;clip-path:inset(0 100% 0 0)"),
    name: "half of a dark star over a faint one",
    why: "two drawings share the star",
  },
  {
    expect: { "#t": "review" },
    html: star("rgba(0,0,0,.1)"),
    name: "a see-through star over a faint one",
    why: "the two stars mix",
  },
  {
    expect: { "#t": "certain" },
    html: emptyBox('<svg viewBox="0 0 24 24" width="14" height="14"></svg>'),
    name: "chakra checkbox with an empty svg while it is not checked",
    why: "an svg without shapes draws nothing, so the border is all there is, 1.5:1",
  },
  {
    expect: { "#t": "certain" },
    html: emptyBox(
      '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 12l5 5L20 6" fill="none" stroke="#ccc"/></svg>'
    ),
    name: "checkbox with a border and a faint mark inside",
    why: "the border and the mark both stay under 3:1",
  },
  {
    expect: { "#t": "none" },
    html: emptyBox(
      '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 12l5 5L20 6" fill="none" stroke="#111"/></svg>'
    ),
    name: "checkbox with a border and a dark mark inside",
    why: "the mark alone shows where the control is",
  },
  {
    expect: { "#t": "review" },
    html: emptyBox(
      `<span style="display:block;width:18px;height:18px;overflow:hidden">${DARK_TICK.replace("<svg", '<svg style="transform:translateY(30px)"')}</span>`
    ),
    name: "dark mark moved down out of its box until it is checked",
    why: "the box cuts the mark, so only the 1.5:1 border shows",
  },
  {
    expect: { "#t": "review" },
    html: emptyBox(
      DARK_TICK.replace("<path", '<path transform="translate(0 40)"')
    ),
    name: "dark mark moved out of its own svg",
    why: "the svg cuts the mark, so only the 1.5:1 border shows",
  },
  {
    expect: { "#t": "review" },
    html: emptyBox(
      DARK_TICK.replace(
        "<path",
        '<clipPath id="none"><rect width="0" height="24"/></clipPath><path clip-path="url(#none)"'
      )
    ),
    name: "dark mark under a clip path without width",
    why: "nothing of the mark shows until the clip opens",
  },
  {
    expect: { "#t": "review" },
    html: emptyBox(
      `<span style="position:relative;display:block">${DARK_TICK}<span style="position:absolute;inset:0;background:#fff"></span></span>`
    ),
    name: "dark mark under a white cover",
    why: "the cover hides the mark until it slides away",
  },
  {
    expect: { "#t": "none" },
    html: emptyBox(
      DARK_TICK.replace(
        "<path",
        '<defs><clipPath id="figma"><rect width="24" height="24" fill="white"/></clipPath><path d="M0 0h2v2z"/></defs><path style="display:none" d="M0 0h2v2z"/><path clip-path="url(#figma)"'
      )
    ),
    name: "dark mark exported with a clip path as large as the icon and spare shapes",
    why: "the clip cuts nothing and the spare shapes are not drawn, so the mark shows whole",
  },
  {
    expect: { "#t": "review" },
    html: `<style>#wipe rect{width:0}</style>${emptyBox(DARK_TICK.replace("<path", '<clipPath id="wipe"><rect width="24" height="24"/></clipPath><path clip-path="url(#wipe)"'))}`,
    name: "dark mark whose clip a style sheet keeps closed until it is checked",
    why: "the attribute says 24, but the drawn clip has no width",
  },
  {
    expect: { "#t": "review" },
    html: emptyBox(
      `<span style="position:relative;display:block">${DARK_TICK}<span style="position:absolute;inset:0;box-shadow:inset 0 0 0 10px #fff"></span></span>`
    ),
    name: "dark mark under a thick inset shadow",
    why: "the shadow fills the box and hides the mark",
  },
  {
    expect: { "#t": "none" },
    html: emptyBox(
      `<span style="position:relative;display:block">${DARK_TICK}<span style="position:absolute;inset:0;box-shadow:inset 0 2px 4px 0 rgba(0,0,0,.05),inset 0 0 0 10px transparent"></span></span>`
    ),
    name: "dark mark under a faint inset shadow (tailwindcss.com)",
    why: "a shadow this faint does not hide the mark",
  },
  {
    expect: { "#t": "none" },
    html: `<style>.halo::before{content:"";position:absolute;inset:-4px;z-index:-1;background:#eef}.ring::after{content:"";position:absolute;inset:-3px;border:1px solid #eee}</style>${emptyBox(
      `<span class="halo ring" style="position:relative;z-index:0;display:block">${DARK_TICK}<span style="position:absolute;inset:0;background:rgba(0,0,0,.04)"></span></span>`
    )}`,
    name: "dark mark with a halo behind it, a ring around it and a faint ripple",
    why: "none of them hides the mark",
  },
  {
    expect: { "#t": "none" },
    html: emptyBox(`<span style="display:contents">${DARK_TICK}</span>`),
    name: "dark mark inside a wrapper with display contents",
    why: "the wrapper has no box, but the mark is drawn",
  },
  {
    expect: { "#t": "certain" },
    html: nested("rgba(255,255,255,.24)"),
    name: "checkbox whose border is drawn three levels down (naiveui.com)",
    why: "the only painted part has the size of the control and reaches 2.15:1",
  },
  {
    expect: { "#t": "none" },
    html: nested("rgba(255,255,255,.7)"),
    name: "checkbox whose clear border is drawn three levels down",
    why: "the only painted part has the size of the control and holds 3:1",
  },
  {
    expect: { "#t": "certain" },
    html: `<div style="position:relative">${nested("rgba(255,255,255,.24)")}<div style="position:absolute;inset:0;border:1px solid #555"></div></div>`,
    name: "the same checkbox in a list framed by an empty layer (naiveui.com)",
    why: "the frame draws only its own edge, far from the checkbox",
  },
  {
    expect: { "#t": "none" },
    html: '<label style="position:relative;display:inline-flex;padding:0 14px;background:#99e2b7;font:14px/34px Arial"><input type="radio" id="t" checked style="position:absolute;opacity:0;inset:0;margin:0"><div style="position:absolute;inset:0;box-shadow:inset 0 0 0 1px transparent"></div><div>dots</div></label>',
    name: "segmented radio whose words lie over its state layer (naiveui.com)",
    why: "the words and the fill show the control, there is no box to find",
  },
  {
    expect: { "#t": "certain" },
    html: framed("#e0e0e6", "0"),
    name: "white checkbox on a gray row with its border on a child (naiveui.com)",
    why: "the fill and the border both stay under 3:1 and the mark is not shown",
  },
  {
    expect: { "#t": "none" },
    html: framed("#767c82", "0"),
    name: "white checkbox on a gray row with a clear border on a child",
    why: "the border holds 3:1 on both sides",
  },
  {
    expect: { "#t": "none" },
    html: framed("#e0e0e6", "1"),
    name: "white checkbox on a gray row with a mark in a layer of its own",
    why: "the dark mark alone shows where the control is",
  },
  {
    expect: { "#a": "none", "#b": "certain", "#c": "none", "#d": "certain" },
    html: `<div role="radiogroup" aria-label="Rate" style="display:flex">${[
      ["a", "b"],
      ["c", "d"],
    ]
      .map(
        (pair) =>
          `<div style="position:relative">${pair.map(half).join("")}</div>`
      )
      .join("")}</div>`,
    name: "rating in half steps with two radios on every star (mantine.dev)",
    why: "both radios of a star show the same star, so it is reported once",
  },
  {
    expect: { "#a": "review", "#b": "none" },
    html: `<div role="radiogroup" aria-label="Rate" style="position:relative;width:20px">${half("a", 0).replace("position:absolute;display:block", "position:absolute;z-index:1;display:block").replace(";clip-path:inset(0 100% 0 0)", "")}${half("b", 1)}</div>`,
    name: "two radios on one star where the first one lies on top",
    why: "the star people see belongs to the first radio, so that one is asked about",
  },
  {
    expect: { "#a": "none", "#b": "certain" },
    html: `<div role="radiogroup" aria-label="Rate" style="position:relative;width:20px">${half("a", 0).replace("position:absolute;display:block", "position:absolute;z-index:1;display:block")}${half("b", 1)}</div>`,
    name: "two radios on one star where the first one is cut away",
    why: "a star cut to nothing hides nothing, so the second one is what people see",
  },
];

const HIDDEN_BOX =
  "position:absolute;width:16px;height:16px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);border:1px solid #ddd;background:none";

const CUT_AWAY: readonly EdgeCase[] = [
  {
    expect: { "#t": "none" },
    html: page(
      `<label style="position:relative;display:block;padding:12px"><button id="t" type="button" role="checkbox" aria-checked="false" aria-label="light" style="${HIDDEN_BOX}"></button>Light</label>`
    ),
    name: "custom checkbox cut away inside a card (ui.nuxt.com)",
    why: "the card is what people see, the box paints nothing",
  },
  {
    expect: { "#t": "none" },
    html: page(
      `<div style="position:absolute;width:200px;height:40px;overflow:hidden;clip-path:inset(50%)"><button id="t" type="button" aria-label="copy"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M0 0h16v16H0z" fill="#ddd"/></svg></button></div>`
    ),
    name: "icon button inside a part that is cut away",
    why: "nothing of the icon is painted",
  },
];

const CHOICE =
  "appearance:none;width:60px;height:40px;margin:0;border:1px solid #e8e8e8;background:#fafafa";

const WORDED: readonly EdgeCase[] = [
  {
    expect: { "#a": "none", "#b": "none" },
    html: page(
      `<style>input::after{content:attr(aria-label)}#b::after{color:rgba(0,0,0,.5)}</style><input id="a" type="radio" name="n" aria-label="Preview" style="${CHOICE}"><input id="b" type="checkbox" aria-label="2" style="${CHOICE};width:32px">`
    ),
    name: "radio and checkbox that show their label inside (daisyui.com)",
    why: "the words say what the control is, so its faint border carries nothing",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "review" },
    html: page(
      `<style>input::after{content:attr(aria-label)}#b::after{position:absolute;left:40px}#c::after{color:#eee}</style><input id="a" type="checkbox" aria-label="Weekly news" style="${CHOICE};width:20px;height:20px;margin-right:120px"><input id="b" type="checkbox" aria-label="A1" style="${CHOICE};position:relative;width:32px;margin-right:60px"><input id="c" type="radio" name="n" aria-label="Preview" style="${CHOICE}">`
    ),
    name: "daisyui.com checkbox with its label drawn beside it, and a radio whose drawn words nobody can read",
    why: "words outside the box don't show where the box is, and words at 1.16:1 show nothing",
  },
  {
    expect: { "#a": "review", "#b": "review", "#c": "review" },
    html: page(
      `<style>input::after{content:"Yes"}#a::after{margin-left:28px}#b::after{display:block;transform:translateX(28px)}#c::after{opacity:.2}</style><input id="a" type="checkbox" aria-label="A" style="${CHOICE};margin-right:60px"><input id="b" type="checkbox" aria-label="B" style="${CHOICE};margin-right:60px"><input id="c" type="checkbox" aria-label="C" style="${CHOICE}">`
    ),
    name: "checkbox whose drawn words are pushed aside or faded",
    why: "words that leave the box or fade out don't show where the box is",
  },
  {
    expect: { "#a": "review", "#b": "certain" },
    html: page(
      `<style>input{appearance:none;width:20px;height:20px;margin:0;border:1px solid #e8e8e8;background:#fff}#a::after{content:"\\2713"}#b::after{content:"on";display:none}</style><input id="a" type="checkbox" aria-label="A"><input id="b" type="checkbox" aria-label="B">`
    ),
    name: "checkbox whose drawn content is a check mark or hidden",
    why: "nothing but the faint border shows where the box is",
  },
];

const SUITES = {
  "non-text": {
    "field-boundary": BOUNDARY,
    "non-text-contrast": [
      ...BOXES,
      ...SWITCHES,
      ...ICONS,
      ...OTHERS,
      ...SEE_THROUGH,
      ...SPRITES,
      ...WRAPPED,
      ...DRAWN_BOXES,
      ...OFF_CANVAS,
      ...FACES,
      ...ON_BLOCKS,
      ...BLANK_DRAWINGS,
      ...CUT_AWAY,
      ...WORDED,
    ],
  },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

const OPAQUE_ORIGIN: Readonly<Record<string, readonly EdgeCase[]>> = {
  "non-text-contrast": [
    {
      expect: { "#t": "none" },
      html: page(
        `<a href="/" id="t" aria-label="Acme home" style="${ICON_BUTTON}color:#eee">${SOLID}</a>`
      ),
      name: "home logo link in a document with an opaque origin",
      why: "a sandboxed srcdoc frame reports origin null while / still resolves to its parent's site, so the link is still home",
    },
  ],
};

export { OPAQUE_ORIGIN, SUITES, mintlify, playOn };
