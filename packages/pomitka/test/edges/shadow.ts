import type { EdgeCase } from "../edges";

const host = (inner: string, outer = ""): string =>
  `<div id="h">${outer}<template shadowrootmode="open">${inner}</template></div>`;

const CROSS =
  '<svg width="24" height="24" viewBox="0 0 24 24" style="display:block"><path fill="none" stroke="currentColor" stroke-width="2" d="M5 12h14M12 5v14"/></svg>';

const iconButton = (inner: string, attrs = ""): string =>
  `<button type="button" id="a"${attrs} style="display:flex;padding:8px;border:0;background:#fff;color:#111;font:16px/24px Arial"><span style="color:#ddd">${CROSS}</span>${inner}</button>`;

const TABLE: Record<string, readonly EdgeCase[]> = {
  "aria-attr": [
    {
      expect: { "#h >>> #a": "certain" },
      html: host(`<div id="a" aria-labeledby="x">x</div>`),
      name: "misspelt attribute in a shadow root",
      why: "the rule reads only the element's own attributes, meta.shadow",
    },
  ],
  "aria-prohibited": [
    {
      expect: { "#a": "safe" },
      html: host(
        `<ul><slot></slot></ul>`,
        `<li id="a" aria-label="Step one of three">Step 1</li>`
      ),
      name: "li slotted into a shadow ul with aria-label",
      why: "HTML-AAM maps li to listitem when its flat-tree parent is a list, and aria-label is allowed on listitem (ARIA in HTML)",
    },
  ],
  contrast: [
    {
      expect: { "#h >>> #a": "none" },
      html: host(
        `<p id="a" style="color:#111;background:#fff;font:16px sans-serif">dark</p>`
      ),
      name: "dark text in a shadow root",
      why: "passes 1.4.3",
    },
    {
      expect: { "#h >>> #a": "certain" },
      html: host(
        `<p id="a" style="color:#bbb;background:#fff;font:16px sans-serif">pale</p>`
      ),
      name: "pale text in a shadow root",
      why: "the browser paints it like any other text, 1.9:1",
    },
    {
      expect: { "#a": "certain", "#b": "none" },
      html: `${host(
        `<div style="position:relative;background:#fff"><slot></slot></div>`,
        `<p id="a" style="margin:0;color:#bbb;font:16px/24px sans-serif">pale</p>`
      )}${host(
        `<div style="position:relative;background:#fff"><slot></slot><div style="position:absolute;inset:0;background:#fff"></div></div>`,
        `<p id="b" style="margin:0;color:#bbb;font:16px/24px sans-serif">pale</p>`
      )}`,
      name: "slotted text under an opaque layer of the host's own shadow root",
      why: "the layer covers the second text, so nobody sees it",
    },
    {
      expect: { "#a": "review" },
      html: `<div style="position:relative;width:300px;height:200px;background:#fff">${host(
        `<img alt="" data-src="/a.jpg" style="display:block;width:300px;height:200px">`
      )}<p id="a" style="position:absolute;left:20px;top:20px;margin:0;font:16px/24px Arial;color:#fefefe">Videos</p></div>`,
      name: "caption over a photo that another component still has to load",
      why: "the picture shows under the words once it is there",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: `<x-button aria-disabled="true" id="h"><template shadowrootmode="open"><button type="button" id="a" style="background:#fff;color:#bbb">Save</button></template></x-button>`,
      name: "pale button of a component that is disabled on its host",
      why: "the whole control is off, which 1.4.3 exempts",
    },
    {
      expect: { "#h": "none", "#b": "none", "#c": "certain" },
      html: `${host('<button type="button" disabled style="background:#fff;color:#bbb"><slot></slot></button>', "Save")}<div><span id="b">Save</span><template shadowrootmode="open"><button type="button" aria-disabled="true" style="background:#fff;color:#bbb"><slot></slot></button></template></div><div><span id="c">Save</span><template shadowrootmode="open"><button type="button" style="background:#fff;color:#bbb"><slot></slot></button></template></div>`,
      name: "pale text slotted into a disabled button",
      why: "the button that draws the text is off, the last one is not",
    },
  ],
  "dup-id": [
    {
      expect: { "#h >>> #x": "none", "#x": "none" },
      html: `<p id="x">light</p>${host(`<p id="x">shadow</p>`)}`,
      name: "same id in light dom and a shadow root",
      why: "ids are scoped per tree; ACT 3ea0c8 compares within one document tree",
    },
    {
      expect: { "#h >>> #r": "review" },
      html: host(
        `<p id="x">one</p><p id="x">two</p><button id="r" aria-labelledby="x"></button>`
      ),
      name: "referenced id duplicated inside one shadow root",
      why: "the reference resolves to the first match; the rule reviews referenced duplicates",
    },
    {
      expect: { "#r": "none" },
      html: `<p id="x">light</p><button id="r" aria-labelledby="x"></button>${host(`<p id="x">shadow</p>`)}`,
      name: "light reference with a same-named id in a shadow root",
      why: "ids are scoped per tree",
    },
  ],
  "hidden-focus": [
    {
      expect: { "#a": "certain" },
      html: host(
        `<div aria-hidden="true"><slot></slot></div>`,
        `<button id="a">Go</button>`
      ),
      name: "button slotted into an aria-hidden shadow wrapper",
      why: "WCAG 4.1.2 via ACT 6cfa84: the flat tree puts a focusable button inside aria-hidden",
    },
    {
      expect: { "#h >>> #a": "certain" },
      html: host(`<button id="a">Go</button>`).replace(
        '<div id="h">',
        '<div id="h" aria-hidden="true">'
      ),
      name: "button in the shadow root of an aria-hidden host",
      why: "WCAG 4.1.2 via ACT 6cfa84: every browser puts the button in the tab order and hides it from assistive technology",
    },
    {
      expect: { "#a": "none", "#h >>> #b": "none" },
      html: host(
        `<div aria-hidden="true"><button id="b">Go</button><slot></slot></div>`,
        `<button id="a">Stop</button>`
      ).replace('<div id="h">', '<div id="h" tabindex="-1">'),
      name: "buttons in and under a host with a negative tabindex",
      why: "HTML: a host with a negative tabindex takes its shadow tree and its slotted content out of sequential focus navigation; Tab passes both buttons in Chromium, Firefox and WebKit",
    },
    {
      expect: { "#a": "none" },
      html: host(
        `<div aria-hidden="true"><slot tabindex="-1"></slot></div>`,
        `<button id="a">Stop</button>`
      ),
      name: "button in a slot with a negative tabindex",
      why: "HTML: a slot is a focus scope owner too, and Tab passes what it holds",
    },
    {
      expect: { "#h >>> #a": "certain" },
      html: host(
        `<div aria-hidden="true"><button id="a">Go</button></div>`
      ).replace('<div id="h">', '<div id="h" tabindex="-0.5">'),
      name: "button in a host with tabindex -0.5",
      why: "HTML reads an integer, so -0.5 is 0 and Tab reaches the button",
    },
    {
      expect: { "#h >>> #a": "certain" },
      html: `<div tabindex="-1">${host(`<div aria-hidden="true"><button id="a">Go</button></div>`)}</div>`,
      name: "button in a shadow root below a plain box with a negative tabindex",
      why: "a negative tabindex on an element that is not a host leaves the elements inside it in the tab order",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(`<button id="a">Go</button>`).replace(
        '<div id="h">',
        '<div id="h" aria-hidden="true" data-base-ui-inert>'
      ),
      name: "button in a component that an open popup hides",
      why: "the popup library marks the host, and it keeps focus inside the popup",
    },
  ],
  "image-alt": [
    {
      expect: { "#h >>> #a": "certain" },
      html: host(
        `<img id="a" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">`
      ),
      name: "image without alt in a shadow root",
      why: "own attributes decide it, meta.shadow",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(
        `<img id="a" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20">`
      ),
      name: "decorative image in a shadow root",
      why: 'alt="" is decorative',
    },
    {
      expect: { "#h >>> #a": "none" },
      html: `<button aria-label="Close"><span id="h"><template shadowrootmode="open"><img id="a" src="x.png" width="10" height="10"></template></span></button>`,
      name: "image in the shadow root of a button's child",
      why: "WAI-ARIA 1.2 children presentational: the flat tree puts the image inside the button, so it is not exposed",
    },
    {
      expect: { "#a": "none" },
      html: host(
        `<div aria-hidden="true"><slot></slot></div>`,
        `<img id="a" src="x.png" width="10" height="10">`
      ),
      name: "image slotted into an aria-hidden shadow wrapper",
      why: "WAI-ARIA 1.2 aria-hidden applies to the flat tree; ACT 23a2a8 only applies to images in the accessibility tree",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(`<img id="a" src="x.png" width="10" height="10">`).replace(
        '<div id="h">',
        '<div id="h" aria-hidden="true">'
      ),
      name: "image in the shadow root of an aria-hidden host",
      why: "WAI-ARIA 1.2: aria-hidden on the host hides its shadow tree too; ACT 23a2a8 is inapplicable",
    },
  ],
  list: [
    {
      expect: { "#h >>> #a": "review" },
      html: host(`<li id="a">orphan</li>`),
      name: "li at the top of a shadow root under a div host",
      why: "the host is its parent in the flat tree; certain becomes review in shadow roots",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(`<li id="a">slotted</li>`).replace(
        '<div id="h">',
        '<div id="h" role="list">'
      ),
      name: "li at the top of a shadow root under a list host",
      why: "the host exposes the list role",
    },
  ],
  name: [
    {
      expect: { "#h >>> #a": "certain" },
      html: host(`<button id="a"></button>`),
      name: "empty button in a shadow root",
      why: "ACT 97a4e1, no content anywhere",
    },
    {
      expect: { "#a": "any" },
      html: '<button id="a"><span id="h"><template shadowrootmode="open"><span aria-hidden="true"><slot></slot></span></template>Save</span></button>',
      name: "only text is slotted into an aria-hidden wrapper",
      why: "accname 2.A: the slotted text is hidden, so the button has no name",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a"><span id="h"><template shadowrootmode="open">Save</template></span></button>`,
      name: "button named by text in a child's shadow root",
      why: "accname traverses the flat tree; the shadow text names it",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(
        `<button id="a" aria-labelledby="l"></button><span id="l">Close</span>`
      ),
      name: "labelledby resolved inside the same root",
      why: "IDREFs resolve in the element's own tree",
    },
    {
      expect: { "#h >>> #a": "review" },
      html: `<span id="l">Close</span>${host(`<button id="a" aria-labelledby="l"></button>`)}`,
      name: "labelledby pointing out of the shadow root",
      why: "Chromium and Firefox compute an empty name because IDREFs stay in their own root; the reference-target proposal may change that, so review",
    },
    {
      expect: { "#o >>> #h >>> #a": "review" },
      html: `<div id="o"><template shadowrootmode="open"><span id="l">Close</span>${host(`<button id="a" aria-labelledby="l"></button>`)}</template></div>`,
      name: "labelledby pointing into the enclosing shadow root",
      why: "Chromium and Firefox compute an empty name: a label one root up is not followed, so review",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: `<span id="l">Close</span>${host(`<button id="a"></button>`)}`,
      name: "shadow button labeled through ariaLabelledByElements",
      setup: (root) => {
        const button = root
          .querySelector("#h")
          ?.shadowRoot?.querySelector("#a");

        if (button) {
          Reflect.set(button, "ariaLabelledByElements", [
            root.querySelector("#l"),
          ]);
        }
      },
      why: "element reflection may point out of a shadow root, and Chromium and Firefox name the button Close",
    },
    {
      expect: { "#a": "none" },
      html: `<button id="a"><x-icon id="h"><template shadowrootmode="open"><slot></slot></template>Delete</x-icon></button>`,
      name: "slotted text names the button",
      why: "slotted light-DOM text is part of the name",
    },
    {
      expect: { "#a": "none" },
      html: host(
        `<div aria-hidden="true"><slot></slot></div>`,
        `<button id="a"></button>`
      ),
      name: "empty button slotted into an aria-hidden shadow wrapper",
      why: "WAI-ARIA 1.2 aria-hidden hides the flat-tree subtree; ACT 97a4e1 applies only to elements in the accessibility tree",
    },
    {
      expect: { "#a": "none" },
      html: host(`<div inert><slot></slot></div>`, `<button id="a"></button>`),
      name: "empty button slotted into an inert shadow wrapper",
      why: "HTML inert applies along the flat tree, so the button is not in the accessibility tree; ACT 97a4e1 is inapplicable",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(`<button id="a"></button>`).replace(
        '<div id="h">',
        '<div id="h" aria-hidden="true">'
      ),
      name: "empty button in the shadow root of an aria-hidden host",
      why: "WAI-ARIA 1.2: aria-hidden on the host hides its shadow tree; ACT 97a4e1 is inapplicable",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(`<button id="a"></button>`).replace(
        '<div id="h">',
        '<div id="h" inert>'
      ),
      name: "empty button in the shadow root of an inert host",
      why: "HTML inert covers the host's flat-tree descendants; ACT 97a4e1 is inapplicable",
    },
  ],
  role: [
    {
      expect: { "#h >>> #a": "certain" },
      html: host(`<div id="a" role="buton">x</div>`),
      name: "invalid role in a shadow root",
      why: "own attribute, meta.shadow",
    },
  ],
  target: [
    {
      expect: { "#h >>> #a": "safe", "#h >>> #b": "safe" },
      html: host(
        `<button id="a" style="width:12px;height:12px;padding:0;margin:0;display:block"></button><button id="b" style="width:12px;height:12px;padding:0;margin:0;display:block"></button>`
      ),
      name: "tiny targets in a shadow root",
      why: "engine downgrades inside shadow roots",
    },
  ],
  "non-text-contrast": [
    {
      expect: { "#h >>> #a": "certain" },
      html: host(iconButton("<slot></slot>", ' aria-label="Save"')),
      name: "icon button with an empty slot",
      why: "the faint icon is all the button shows, 1.36:1",
    },
    ...[
      { inner: "<slot></slot>", name: "its own text", outer: "Save" },
      { inner: "<slot>Save</slot>", name: "the slot's fallback text" },
      {
        inner: '<style>slot::after{content:"Save"}</style><slot></slot>',
        name: "a pseudo-element of the slot",
      },
      {
        inner: "<slot></slot>",
        name: "a slotted element",
        outer: "<span>Save</span>",
      },
    ].map(({ inner, name, outer }): EdgeCase => ({
      expect: { "#h >>> #a": "none" },
      html: host(iconButton(inner), outer),
      name: `faint icon in a button named by ${name}`,
      why: "the dark word beside the icon says the same",
    })),
    {
      expect: { "#h >>> #a": "review" },
      html: `<x-button disabled id="h"><template shadowrootmode="open">${iconButton("", ' aria-label="Save"')}</template></x-button>`,
      name: "icon button of a component that is disabled on its host",
      why: "the whole control is off, which 1.4.11 exempts",
    },
    {
      expect: { "#h >>> #a": "none" },
      html: host(
        `<button type="button" id="a" aria-label="Save" style="position:relative;padding:4px;border:0;background:#fff;color:#fff"><slot name="back" style="display:block;position:absolute;inset:0;background:#111"></slot><span style="position:relative;display:block">${CROSS}</span></button>`
      ),
      name: "white icon on a slot that paints a dark box",
      why: "the slot has a box and a fill of its own",
    },
    {
      expect: { "#h >>> #a": "certain", "#h >>> #b": "none" },
      html: host(
        ["#ddd", "#222"]
          .map(
            (color, at) =>
              `<button type="button" id="${at === 0 ? "a" : "b"}" aria-label="Save" style="width:40px;height:40px;padding:0;border:0;background:#fff;color:${color}">${CROSS}</button>`
          )
          .join("")
      ),
      name: "icon buttons in a shadow root",
      why: "the browser paints them like any other icon, #ddd on white is 1.36:1",
    },
    {
      expect: { "#a": "none", "#b": "review" },
      html: ["#111", "#ddd"]
        .map(
          (color, at) =>
            `<div role="checkbox" aria-checked="false" tabindex="0" id="${at === 0 ? "a" : "b"}" aria-label="Pick" style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid #ddd;background:#fff"><span style="display:flex"><template shadowrootmode="open"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 12l5 5L20 6" fill="none" stroke="${color}"/></svg></template></span></div>`
        )
        .join(""),
      name: "checkbox whose mark is drawn by another component",
      why: "the dark mark shows where the box is, the faint one is left to a person",
    },
  ],
};

const MODAL: Record<string, readonly EdgeCase[]> = {
  "hidden-focus": [
    {
      expect: { "#a": "none" },
      html: `<button id="a">behind</button><dialog data-modal><button>inside</button></dialog>`,
      name: "button behind a modal dialog",
      why: "showModal makes the rest inert, not aria-hidden-focusable",
    },
    {
      expect: { "#b": "none" },
      html: `<dialog data-modal><button id="b">inside</button></dialog>`,
      name: "button inside a modal dialog",
      why: "reachable and exposed",
    },
  ],
  "iframe-tabindex": [
    {
      expect: { "#f": "none" },
      html: `<iframe id="f" tabindex="-1" srcdoc="<a href=#>x</a>"></iframe><dialog data-modal><p>hi</p></dialog>`,
      name: "iframe behind a modal dialog",
      why: "inert content isn't in the tab order anyway",
    },
  ],
};

const SUITES = {
  shadow: TABLE,
  modal: MODAL,
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
