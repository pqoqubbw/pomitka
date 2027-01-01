import type { EdgeCase } from "../edges";

const PIXEL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'/%3E";

const titled =
  (text: string): ((root: HTMLElement) => void) =>
  () => {
    document.title = text;
  };

const titleCase = (
  text: string,
  outcome: "review" | "none",
  why: string
): EdgeCase => ({
  expect: { html: outcome },
  html: "<main><h1>Billing</h1></main>",
  name: `title "${text}"`,
  setup: titled(text),
  why,
});

const GENERIC_TITLE: readonly EdgeCase[] = [
  titleCase("React App", "review", "create-react-app default"),
  titleCase("Vite + React + TS", "review", "vite template default"),
  titleCase("vite app", "review", "vite template default, any case"),
  titleCase("Create Next App", "review", "next template default"),
  titleCase("Untitled Document", "review", "F25 authoring tool default"),
  titleCase("Document", "review", "editor snippet default"),
  titleCase("Home", "none", "names the page; F25 does not list it"),
  titleCase("React App | Acme", "none", "names the site too"),
  titleCase(
    "Vite + React: build tools compared",
    "none",
    "an article about vite"
  ),
  titleCase("Billing | Acme", "none", "a real title"),
];

const AUTOCOMPLETE_MISSING: readonly EdgeCase[] = [
  {
    expect: {
      "#code": "none",
      "#count": "none",
      "#phone": "review",
      "#prefix": "review",
      "#qty": "none",
    },
    html: '<div><div><input type="submit" value="-"></div><div><input id="count" type="tel"></div><div><input type="submit" value="+"></div></div><p><input id="code" type="tel" maxlength="1"></p><p><input id="qty" name="cart[qty]" type="tel"></p><p><input id="phone" type="tel" maxlength="12"></p><div><div><button>+</button></div><div><input id="prefix" type="tel"></div></div>',
    name: "number of items and one-digit boxes with the telephone keyboard (masoutis.gr)",
    why: "type tel is used for its keyboard there, and nobody's phone number has one digit or sits between a minus and a plus",
  },
  {
    expect: {
      "#area": "review",
      "#code": "review",
      "#expiry": "review",
      "#line": "review",
      "#more": "review",
      "#zip": "review",
    },
    html: '<form><input id="expiry" type="tel" maxlength="5" aria-label="Expiry date"><input id="code" type="tel" maxlength="4" aria-label="CVC"><input id="zip" type="tel" maxlength="5" aria-label="ZIP code"><input id="area" type="tel" maxlength="3" aria-label="Phone area code"><input id="line" type="tel" maxlength="4" aria-label="Phone line number"></form><div><div><input id="more" type="tel" aria-label="Phone number"></div><button>-</button><button>+</button></div>',
    name: "short boxes with the telephone keyboard whose labels name the data",
    why: "the label says it is a card, a postal code or a part of the person's phone number",
  },
  {
    expect: {
      "#a": "review",
      "#b": "review",
      "#c": "review",
      "#digit": "none",
    },
    html: '<fieldset><legend>Phone number</legend><input id="a" type="tel" maxlength="3"></fieldset><p><input id="b" name="phone2" type="tel" maxlength="3"></p><p><input id="c" type="tel" maxlength="4" aria-label="Tel."></p><p><input id="digit" type="tel" maxlength="1" aria-label="Security code digit 1"></p>',
    name: "parts of a phone number and of a one-time code",
    why: "a legend or a numbered name says it is a phone number, and a box for one digit holds no whole value",
  },
  {
    expect: { "#a": "review" },
    html: '<label>Email <input id="a" type="email"></label>',
    name: "email field",
    why: "type email asks for an email address",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<label>First name <input id="a"></label><label>Phone <input id="b" type="text"></label>',
    name: "first name and phone by label",
    why: "the labels name the person's own data",
  },
  {
    expect: { "#a": "review" },
    html: '<label>Прізвище <input id="a"></label>',
    name: "ukrainian label",
    why: "family name",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Email <input id="a" type="email" autocomplete="email"></label><label>Phone <input id="b" type="tel" autocomplete="off"></label>',
    name: "autocomplete present",
    why: "an explicit value, even off, is the author's decision",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "none" },
    html: '<label>Friend\'s email <input id="a" type="email"></label><label>Invite teammates <input id="b" type="email"></label><label>Recipient phone <input id="c" type="tel"></label>',
    name: "someone else's data",
    why: "1.3.5 is scoped to information about the user",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Project name <input id="a"></label><label>Company name <input id="b"></label>',
    name: "names of things",
    why: "not the person's name",
  },
  {
    expect: { "#a": "none" },
    html: '<label>Name <input id="a"></label>',
    name: "name alone",
    why: "could be the name of anything without other personal fields",
  },
  {
    expect: { "#a": "review" },
    html: '<form><label>Name <input id="a"></label><label>Email <input type="email" autocomplete="email"></label></form>',
    name: "name in a contact form",
    why: "next to an email field it is the person's name",
  },
  {
    expect: { "#a": "none" },
    html: '<label>City <input id="a"></label>',
    name: "city alone",
    why: "weather and store finders ask for a city",
  },
  {
    expect: { "#a": "review", "#b": "review" },
    html: '<form><label>Street address <input id="a"></label><label>Postal code <input id="b"></label></form>',
    name: "address form",
    why: "two address fields together",
  },
  {
    expect: { "#a": "none" },
    html: '<form role="search"><label>Email <input id="a" type="email"></label></form>',
    name: "search form",
    why: "a lookup, not the person's data",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Email <input id="a" type="email" readonly value="a@b.c"></label><label>Email <input id="b" type="email" disabled></label>',
    name: "readonly and disabled",
    why: "nothing to fill in",
  },
  {
    expect: { "#a": "none" },
    html: '<div style="position:absolute;left:-9999px"><input id="a" type="email" name="email2" tabindex="-1"></div>',
    name: "honeypot",
    why: "spam trap fields are out of the tab order",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<label>Search <input id="a" type="search"></label><label>Email address of server <input id="b" type="checkbox"></label>',
    name: "search and checkbox",
    why: "not text entry for personal data",
  },
  {
    expect: { "#a": "none" },
    html: '<label>IP address <input id="a"></label><label>Phone <input type="tel" autocomplete="tel"></label>',
    name: "ip address",
    why: "address here is not a street",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<form class="grid gap-4"><div class="grid gap-2"><label for="a" class="text-sm font-medium leading-none">Email</label><input id="a" type="email" placeholder="m@example.com" autocomplete="email" required class="flex h-9 w-full rounded-md border px-3 py-1"></div><div class="grid gap-2"><label for="b" class="text-sm font-medium leading-none">Password</label><input id="b" type="password" autocomplete="current-password" required class="flex h-9 w-full rounded-md border px-3 py-1"></div><button type="submit">Login</button></form>',
    name: "shadcn login with autocomplete",
    why: "both fields name their purpose",
  },
];

const EMPTY_TH: readonly EdgeCase[] = [
  {
    expect: { "#a": "review", "#b": "none" },
    html: '<table><tr><th id="a"></th><th id="b">Price</th></tr><tr><td>Mug</td><td>9</td></tr></table>',
    name: "empty column header over data",
    why: "the Mug column has no header",
  },
  {
    expect: { "#a": "review" },
    html: '<table><tr><th>Item</th><th>Q1</th></tr><tr><th id="a"> </th><td>12</td></tr></table>',
    name: "empty row header",
    why: "the row has data and no header",
  },
  {
    expect: { "#a": "none" },
    html: '<table><thead><tr><th id="a"></th><th scope="col">Q1</th></tr></thead><tbody><tr><th scope="row">Revenue</th><td>1</td></tr></tbody></table>',
    name: "corner cell",
    why: "only headers sit under and beside it",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: '<table><tr><th id="a"><span class="sr-only">Select</span></th><th id="b" aria-label="Actions"></th><th>Name</th></tr><tr><td>1</td><td>2</td><td>Ada</td></tr></table>',
    name: "hidden text or aria-label",
    why: "the header has a name",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a"><button type="button" role="checkbox" aria-checked="false" aria-label="Select all"></button></th><th>Name</th></tr><tr><td><button type="button" role="checkbox" aria-checked="false" aria-label="Select row"></button></td><td>Ada</td></tr></table>',
    name: "checkbox column",
    why: "the header holds a control",
  },
  {
    expect: { "#a": "none" },
    html: '<table class="w-full caption-bottom text-sm"><thead class="[&_tr]:border-b"><tr class="border-b"><th class="h-10 px-2">Email</th><th id="a" class="h-10 px-2"></th></tr></thead><tbody><tr class="border-b"><td class="p-2">ada@example.com</td><td class="p-2"><button type="button" aria-haspopup="menu"><span class="sr-only">Open menu</span></button></td></tr></tbody></table>',
    name: "shadcn data table actions column",
    why: "the cells under it only hold buttons",
  },
  {
    expect: { "#a": "none" },
    html: '<table><tr><th id="a"></th><th>Name</th></tr><tr><td></td><td>Ada</td></tr></table>',
    name: "empty column",
    why: "no data under it",
  },
  {
    expect: { "#a": "review" },
    html: '<div role="table"><div role="row"><span role="columnheader" id="a"></span><span role="columnheader">Price</span></div><div role="row"><span role="cell">Mug</span><span role="cell">9</span></div></div>',
    name: "aria table",
    why: "same as a native table",
  },
  {
    expect: { "#a": "none" },
    html: '<table role="presentation"><tr><th id="a"></th><th>x</th></tr><tr><td>Mug</td><td>9</td></tr></table>',
    name: "layout table",
    why: "not a data table",
  },
];

const LONG =
  "Quarterly revenue report for the northern region with every store and every product line";

const CODE = [
  "import { Accordion } from 'mentha/accordion';",
  "",
  "export const Example = () => (",
  "  <Accordion.Root>",
  "    <Accordion.Item value='one'>",
  "      <Accordion.Trigger>One</Accordion.Trigger>",
  "    </Accordion.Item>",
  "  </Accordion.Root>",
  ");",
]
  .join("\n")
  .replaceAll("<", "&lt;");

const codeBlock = (button: string): string =>
  `<div style="display:flex;flex-direction:column;gap:4px"><div style="position:relative;display:flex;flex-direction:column;overflow:hidden;contain:layout paint"><div id="a" role="group" style="max-height:60px;overflow-x:auto;overflow-y:hidden;font:13px/20px monospace"><pre style="margin:0">${CODE}</pre></div></div><button type="button" ${button}>Show all lines</button></div>`;

const ELLIPSIS =
  "width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:14px/20px sans-serif";

const CLAMP =
  "width:120px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;font:14px/20px sans-serif";

const FIXED =
  "width:120px;height:40px;overflow:hidden;font:14px/20px sans-serif";

const excerpt = (id: string): string =>
  `<div><p id="${id}" style="width:240px;height:40px;margin:0;overflow:hidden;font:14px/20px sans-serif">${LONG} ${LONG} ${LONG}</p></div>`;

const photoLink = (href: string, size = 90): string =>
  `<a href="${href}" style="display: block; font-size: 0"><img src="${PIXEL}" alt="" width="${size}" height="${size}"></a>`;

const LONG_NAME = "Coat with a warm hood and two deep pockets ".repeat(4);

const storyTitle = (href: string): string =>
  `<h2><a href="${href}">Port</a></h2>`;

const CLIPPED_TEXT: readonly EdgeCase[] = [
  {
    expect: {
      "#beside": "review",
      "#edge": "none",
      "#lifted": "review",
      "#layer": "none",
      "#off": "review",
      "#over": "none",
      "#raised": "none",
      "#pulsing": "review",
      "#scrolled": "review",
      "#small": "review",
    },
    html: `<style>.card { position: relative; width: 200px; height: 120px } .card div { padding-top: 60px } .card p { display: -webkit-box; margin: 0; overflow: hidden; font: 16px/20px sans-serif; -webkit-line-clamp: 1; -webkit-box-orient: vertical } .whole::after, .top::after, .off::after, .small::after, .edge::after { content: ""; position: absolute; inset: 0 } .off::after { pointer-events: none } .small::after, .edge::after { bottom: auto; height: 50px } .edge::after { height: 72px } .layer { position: absolute; inset: 0 } .top::after { z-index: 2 } .card .lift { position: relative; z-index: 1 } @keyframes dim { to { opacity: 0.5 } } .card .pulse { animation: dim 60s steps(2, jump-none) infinite } .card .scroll { height: 60px; overflow: auto }</style>${[
      ["over", "whole"],
      ["layer", "layer"],
      ["off", "off"],
      ["small", "small"],
      ["edge", "edge"],
      ["beside", ""],
      ["lifted", "whole", "lift"],
      ["raised", "top", "lift"],
      ["pulsing", "whole", "pulse"],
      ["scrolled", "whole", "scroll"],
    ]
      .map(
        ([id, kind, holder = ""]) =>
          `<div class="card"><a href="/item" class="${kind}" aria-label="Item"></a><div class="${holder}"><p id="${id}" class="title">Free delivery on every order over fifty euros now</p></div></div>`
      )
      .join("")}`,
    name: "cut title under a link stretched over its card (agroinform.hu)",
    why: "a click on the text opens the item, but not when the link lets clicks through, ends above most of the text, lies under it or stays while the text scrolls",
  },
  {
    expect: {
      "#above": "review",
      "#anchor": "review",
      "#bare": "review",
      "#home": "review",
      "#mixed": "review",
      "#shell": "review",
      "#teaser": "none",
    },
    html: `<article><div>${storyTitle("/port")}<a href="/authors">Staff</a>${excerpt("teaser")}</div></article><article><div><h2>Port</h2><a href="/authors">Staff</a>${excerpt("bare")}</div></article><article><div>${storyTitle("/port")}<h3>Ferry</h3>${excerpt("mixed")}</div></article><article><div>${excerpt("above")}${storyTitle("/port")}</div></article><article><div>${storyTitle("#port")}${excerpt("anchor")}</div></article><article><div>${storyTitle("/")}${excerpt("home")}</div></article><main><header>${storyTitle("/about")}</header>${excerpt("shell")}</main>`,
    name: "cut excerpt under a title that links to the whole story (newscenter.ro)",
    why: "the linked page shows the text; a link to the same page or the home page, a title of another story and a title outside the main part do not",
  },
  {
    expect: {
      "#icon": "review",
      "#item": "none",
      "#long": "review",
      "#plain": "review",
      "#same": "review",
      "#shared": "review",
      "#titled": "none",
      "#vector": "review",
      "#wide": "review",
      "#zoom": "review",
    },
    html: [
      ["item", photoLink("/coat"), "Coat", 90],
      [
        "titled",
        `${photoLink("/coat")}</div><div><a href="/coat">Buy</a>`,
        "Coat",
        90,
      ],
      ["long", photoLink("/coat"), LONG_NAME, 90],
      ["plain", '<a href="/authors">Staff</a>', "Coat", 90],
      ["same", photoLink("#coat"), "Coat", 90],
      [
        "vector",
        `${photoLink("/coat")}<svg width="9" height="9"><a href="/coat"><rect width="9" height="9"/></a></svg>`,
        "Coat",
        90,
      ],
      [
        "zoom",
        `<a style="display: block; font-size: 0"><img src="${PIXEL}" alt="" width="90" height="90"></a>`,
        "Coat",
        90,
      ],
      ["shared", `${photoLink("/coat")}${photoLink("/hat")}`, "Coat", 90],
      ["icon", photoLink("/help", 20), "Refund", 20],
      ["wide", photoLink("/dashboard"), "Your card was declined", 140],
    ]
      .map(
        ([id, links, name, width]) =>
          `<ul><li><div>${links}</div><header><p id="${id}" style="width: ${width}px; height: 16px; margin: 0; font: 14px/16px sans-serif; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1">${name} with a warm hood and pockets</p></header></li></ul>`
      )
      .join(""),
    name: "cut product name under the photo that links to the product (mac-house.co.jp)",
    why: "the linked page shows the name; a long text, a link without a photo, a link to the same page, two products, an icon and a logo above a wider text do not prove it",
  },
  {
    expect: { "#bare": "review", "#logo": "none", "#word": "review" },
    html: [
      ["logo", `text-indent: 100%; background: url(&quot;${PIXEL}&quot;)`],
      ["bare", "text-indent: 100%"],
      ["word", `text-indent: 80%; background: url(&quot;${PIXEL}&quot;)`],
    ]
      .map(
        ([id, css]) =>
          `<span id="${id}" style="display: block; width: 120px; height: 30px; font: 20px/30px sans-serif; overflow: hidden; white-space: nowrap; ${css}">Clarks</span>`
      )
      .join(""),
    name: "word pushed out of its box in favor of a picture (clarks.co.jp)",
    why: "the picture shows the word; without a picture or with a part of the word in sight, the text is cut",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review", "#d": "review" },
    html: [
      ["a", "0px, -20px", 20],
      ["b", "0px, 0px", 20],
      ["c", "", 20],
      ["d", "0px, -20px", 60],
    ]
      .map(
        ([id, move, height]) =>
          `<div id="${id}" style="width: 200px; height: 20px; overflow: hidden; font: 16px/20px sans-serif"><div style="${move === "" ? "" : `transform: translate3d(${move}, 0px)`}">${`<p style="margin: 0; height: ${height}px">Free delivery now</p>`.repeat(3)}</div></div>`
      )
      .join(""),
    name: "vertical slider one line tall (lafeltrinelli.it)",
    why: "a script moves each line into the box in turn, but not lines taller than the box or lines nothing moves",
  },
  {
    expect: {
      "#direct": "review",
      "#hint": "review",
      "#leftover": "review",
      "#none": "review",
      "#seated": "review",
      "#tall": "review",
    },
    html: `${[
      ["leftover", "transform: translate(0px, 0px)"],
      ["none", "translate: none; transform: none"],
      ["hint", "transform: translateZ(0)"],
      [
        "seated",
        "position: absolute; top: 50%; transform: translate(0px, -50%)",
      ],
    ]
      .map(
        ([id, move]) =>
          `<div id="${id}" style="position: relative; width: 200px; height: 60px; overflow: hidden; font: 16px/20px sans-serif"><div style="${move}">${'<p style="margin: 0">Terms apply to all orders</p>'.repeat(9)}</div></div>`
      )
      .join(
        ""
      )}<div id="direct" style="width: 200px; height: 20px; overflow: hidden; font: 16px/20px sans-serif"><div style="transform: translate(0px, 0px)">Terms apply<br>to all orders<br>and more<br>words here</div></div><div id="tall" style="width: 200px; height: 20px; overflow: hidden; font: 16px/20px sans-serif"><div style="transform: translate3d(0px, -20px, 0px)">${'<p style="margin: 0; height: 20px">Free delivery on every order over fifty euros now</p>'.repeat(3)}</div></div>`,
    name: "cut text in a box that a script once moved",
    why: "only a track whose pages each fill the box and hold their own text shows them one at a time",
  },
  {
    expect: {
      "#card": "review",
      "#cut": "review",
      "#fine": "review",
      "#float": "review",
      "#gap": "none",
      "#headline": "none",
      "#labeled": "none",
      "#nested": "none",
      "#padded": "none",
      "#pulled": "review",
      "#spare": "none",
    },
    html: [
      ["gap", 24, "", '<p style="margin: 0 0 4px">Free delivery now</p>'],
      [
        "padded",
        20,
        "box-sizing: content-box; padding: 4px 0",
        '<p style="margin: 0">Free delivery now</p>',
      ],
      [
        "spare",
        20,
        "",
        '<p style="margin: 0">Free delivery now</p><p style="display: none">Later</p><div></div>',
      ],
      [
        "headline",
        40,
        "",
        '<p style="margin: 0; font: bold 40px/1 Futura, Georgia, serif">Sale</p>',
      ],
      [
        "cut",
        40,
        "",
        '<div style="height: 40px; font-size: 40px"><p style="margin: 0; font: 10px/12px sans-serif">Terms<br>apply<br>to all<br>orders</p></div>',
      ],
      [
        "fine",
        60,
        "",
        '<div style="height: 60px"><h2 style="margin: 0; font: bold 40px/52px sans-serif">Sale</h2><p style="margin: 0; font: 14px/16px sans-serif">Terms</p></div>',
      ],
      [
        "labeled",
        40,
        "",
        '<div style="position: relative; height: 40px"><h2 style="margin: 0; font: bold 40px/1 Futura, Georgia, serif">Sale</h2><span style="position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; white-space: nowrap">Slide 2 of 3</span><i style="position: absolute; top: 32px; font: 10px/12px sans-serif; visibility: hidden">Tip</i></div>',
      ],
      [
        "nested",
        40,
        "",
        '<div style="font: 16px/24px sans-serif"><h2 style="margin: 0; font: bold 40px/1 Futura, Georgia, serif">Sale</h2></div>',
      ],
      [
        "pulled",
        60,
        "",
        '<h3 style="margin: 0; font: inherit">Terms</h3><p style="margin: -3px 0 0">Terms apply</p><p style="margin: 0">to all orders</p>',
      ],
      [
        "card",
        80,
        "box-sizing: border-box; padding: 24px",
        '<p style="margin: 0; line-height: 24px">Terms apply</p><p style="margin: 0; line-height: 24px">to all orders</p>',
      ],
      [
        "float",
        60,
        "",
        '<b style="float: left; width: 200px">Terms</b><p style="margin: 0">Terms apply</p><p style="margin: 0">to all orders</p>',
      ],
    ]
      .map(
        ([id, height, look, pages]) =>
          `<div id="${id}" style="width: 200px; height: ${height}px; overflow: hidden; font: 16px/20px sans-serif; ${look}"><div style="transform: translate3d(0px, 0px, 0px)">${String(pages).repeat(3)}</div></div>`
      )
      .join(""),
    name: "vertical sliders with gaps, padding and spare slides",
    why: "each step moves about one box, a page of lines moves by less",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review" },
    html: `<div id="a" style="${FIXED}; position: absolute; clip-path: inset(50%)">${LONG}</div><div style="position: absolute; clip: rect(0, 0, 0, 0)"><div id="b" style="${FIXED}">${LONG}</div></div><div id="c" style="${FIXED}; clip-path: inset(0px)">${LONG}</div>`,
    name: "cut text that a clip hides whole (bits-ui.com)",
    why: "a screen reader only text with its own width shows nothing on screen, so no part of it is cut for people",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div style="position: relative"><div id="a" style="${FIXED}">${LONG}</div><div class="ant-listy-scrollbar" style="position: absolute; top: 0; right: 0; bottom: 0; width: 8px"></div></div><div class="ps" id="b" style="${FIXED}; position: relative">${LONG}<div class="ps__rail-y" style="position: absolute; top: 0; right: 0; width: 8px; height: 20px"><div class="ps__thumb-y"></div></div></div>`,
    name: "list a script scrolls",
    why: "a drawn scrollbar beside or inside the box moves its text",
  },
  {
    expect: { "#a": "review" },
    html: `<div style="position: relative; height: 300px"><div id="a" style="${FIXED}">${LONG}</div><div class="ps__rail-y" style="position: absolute; top: 0; right: 0; width: 8px; height: 300px"></div></div>`,
    name: "cut heading at the top of a list a script scrolls",
    why: "the scrollbar is as tall as the list and moves the list, not the text inside the heading",
  },
  {
    expect: { "#a": "review" },
    html: `<div style="position: relative; height: 300px"><div id="a" style="${FIXED}">${LONG}</div><div class="ps__rail-x" style="position: absolute; bottom: 0; left: 0; height: 8px; width: 120px"></div></div>`,
    name: "cut heading as wide as the scrollbar at the foot of its list",
    why: "a scrollbar far below the heading moves the list",
  },
  {
    expect: { "#a": "review" },
    html: `<div><div id="a" class="scrollbar-none" style="${FIXED}"><p class="scrollbar-none" style="margin: 0">${LONG}</p></div><p class="scrollbar-none">Next</p></div>`,
    name: "class that only hides scrollbars",
    why: "nothing scrolls the cut text",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="width: 200px; height: 60px; overflow: hidden"><div style="height: 66px; overflow: auto">${LONG} ${LONG}</div></div>`,
    name: "scroller a little taller than its box",
    why: "scrolling brings every line up",
  },
  {
    expect: { "#a": "review" },
    html: `<p id="a" style="${ELLIPSIS}">${LONG}</p>`,
    name: "ellipsis",
    why: "the end of the text is hidden and nothing else shows it",
  },
  {
    expect: { "#a": "review" },
    html: `<p id="a" style="${CLAMP}">${LONG}</p>`,
    name: "line clamp",
    why: "lines after the second are hidden",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" style="${CLAMP}">Short title<span hidden>${LONG}</span></p>`,
    name: "line clamp with room to spare",
    why: "the text fits and the span is not shown at all",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="${FIXED}">${LONG}</div>`,
    name: "fixed height",
    why: "the box cuts the third line",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="${ELLIPSIS}"><span>${LONG}</span></div>`,
    name: "span inside a truncating block",
    why: "the finding sits on the box that cuts",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" style="${ELLIPSIS}" title="${LONG}">${LONG}</p>`,
    name: "title",
    why: "the full text shows on hover",
  },
  {
    expect: { "#a": "none" },
    html: `<a id="a" href="/r/1" style="display:block;${ELLIPSIS}"><span>${LONG}</span></a>`,
    name: "inside a link",
    why: "the link leads to the full item",
  },
  {
    expect: { "#a": "none" },
    html: `<div><p id="a" style="${CLAMP}">${LONG}</p><button type="button" aria-expanded="false">Show more</button></div>`,
    name: "show more button",
    why: "the expand control shows the rest",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="${FIXED};cursor:pointer">${LONG}</div>`,
    name: "clickable box",
    why: "a click on the box can show the rest",
  },
  {
    expect: { "#a": "none", "#b": "review" },
    html: `<div id="a" style="${FIXED};transition:height 0.2s">${LONG}</div><div id="b" style="${FIXED};transition:opacity 0.2s">${LONG}</div>`,
    name: "box that animates its height",
    why: "the box is made to grow, a fade says nothing about its size",
  },
  {
    expect: { "#a": "none", "#b": "none", "#c": "review" },
    html: `<div id="a" style="${FIXED}"><div style="transition-property:transform">${LONG}</div></div><div id="b" style="${FIXED}"><div style="will-change:transform">${LONG}</div></div><div id="c" style="${FIXED}"><div style="transition:color 0.2s">${LONG}</div></div>`,
    name: "track of a slider",
    why: "a script moves the text through the box",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="${FIXED}"><div style="transition-property:transform, translate, scale, rotate">${LONG}</div></div>`,
    name: "track with transition-transform from Tailwind 4",
    why: "the class lists every property that moves a box",
  },
  {
    expect: { "#a": "review" },
    html: `<div role="radio" aria-checked="false" tabindex="0"><div id="a" style="${FIXED}">${LONG}</div></div>`,
    name: "cut text in a radio card",
    why: "people read the text of a choice, and choosing it shows nothing more",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div id="a" style="${FIXED}"><p style="opacity:0">${LONG}</p></div><div id="b" role="img" aria-label="Map of offices" style="${FIXED}">${LONG}</div>`,
    name: "text nobody reads as text",
    why: "it is see-through, or part of a picture with its own name",
  },
  {
    expect: { "#a": "none" },
    html: `<p id="a" style="${ELLIPSIS};width:400px">Short title</p>`,
    name: "fits",
    why: "nothing is cut",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:18px;overflow:hidden;font:14px/20px sans-serif;width:300px">One line</div>`,
    name: "descender slack",
    why: "a line box a bit taller than the box is not lost text",
  },
  {
    expect: { "#a": "none" },
    html: `<span id="a" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">${LONG}</span>`,
    name: "sr-only",
    why: "visually hidden on purpose",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:0;overflow:hidden">${LONG}</div>`,
    name: "collapsed panel",
    why: "closed, not cut",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="height:40px;overflow:auto;width:120px">${LONG}</div>`,
    name: "scroll box",
    why: "people can scroll to the rest",
  },
  {
    expect: { "#a": "none" },
    html: `<nav><ul><li><a href="/p"><span id="a" class="truncate" style="${ELLIPSIS}">${LONG}</span></a></li></ul></nav>`,
    name: "shadcn sidebar item",
    why: "truncated link text",
  },
  {
    expect: { "#a": "none" },
    html: `<button type="button" data-state="closed" aria-describedby="t"><span id="a" style="display:block;${ELLIPSIS}">${LONG}</span></button>`,
    name: "tooltip trigger",
    why: "the tooltip shows the full text",
  },
  {
    expect: { "#a": "none", "#b": "none" },
    html: `<div id="a" class="overflow-hidden rounded-xl" style="overflow:hidden;border-radius:12px;width:200px;height:80px"><img src="${PIXEL}" width="300" height="300" alt=""></div><div id="b" class="overflow-hidden rounded-xl" style="overflow:hidden;width:300px"><p>Short card text</p></div>`,
    name: "rounded card that clips an image",
    why: "no text is cut",
  },
  {
    expect: { "#a": "none" },
    html: codeBlock('aria-controls="a" aria-expanded="false"'),
    name: "mintlify.design collapsed code block with a show all button outside the card",
    why: "the button names the box through aria-controls and expands it",
  },
  {
    expect: { "#host >>> #a": "none" },
    html: `<div id="host"><template shadowrootmode="open">${codeBlock('aria-controls="a" aria-expanded="false"')}</template></div>`,
    name: "mintlify.design collapsed code block and its button inside one shadow root",
    why: "the button and the box share the shadow root, so the id resolves there",
  },
  {
    expect: { "#a": "none" },
    html: codeBlock('aria-controls="b a" aria-expanded="false"'),
    name: "bootstrap collapse button that names several targets",
    why: "aria-controls lists the box among other ids",
  },
  {
    expect: { "#a": "review" },
    html: codeBlock('aria-controls="a" aria-expanded="false" hidden'),
    name: "collapsed code block whose show all button is hidden",
    why: "nobody can press a control that is not rendered",
  },
  {
    expect: { "#a": "review" },
    html: `${codeBlock('aria-controls="a"')}<button type="button" aria-controls="a">Next</button>`,
    name: "cut box with two buttons under it that page through it",
    why: "previous and next move to other content and leave the cut part cut",
  },
  {
    expect: { "#a": "review" },
    html: codeBlock('aria-controls="a" role="tab"'),
    name: "cut tab panel above its tab",
    why: "a tab opens the panel and does not make it taller",
  },
  {
    expect: { "#a": "review" },
    html: codeBlock('aria-controls="a" style="margin-top:300px"'),
    name: "cut box with a button far below it that refreshes it",
    why: "a button that expands a box sits at its foot",
  },
  {
    expect: { "#a": "review" },
    html: codeBlock(
      'aria-controls="a" style="align-self:end;margin-top:-60px"'
    ),
    name: "collapsed code block with only a copy button that controls it",
    why: "a control without aria-expanded does not show the cut part",
  },
  {
    expect: { "#a": "none" },
    html: codeBlock('aria-controls="a"'),
    name: "atlassian.design code sample with a show more button under it",
    why: "the button under the cut edge names the box, only aria-expanded is missing",
  },
  {
    expect: { "#a": "review" },
    html: codeBlock('aria-controls="a" aria-expanded="true"'),
    name: "control that says it is already expanded while the box still cuts",
    why: "an expanded control has nothing more to show",
  },
  {
    expect: { "#first #a": "none", "#second #a": "review" },
    html: `<div id="first">${codeBlock('aria-controls="a" aria-expanded="false"')}</div><div id="second">${codeBlock("")}</div>`,
    name: "two code blocks that reuse one id",
    why: "aria-controls resolves to the first box with the id, so the second has no expander",
  },
];

const P1 = "<p>First mix the flour and the water in a bowl</p>";

const P2 = "<p>Then bake the dough for twenty minutes at most</p>";

const STEPS = '<a href="/1">One</a><a href="/2">Two</a><a href="/3">Three</a>';

const MEANINGFUL_SEQUENCE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse;gap:8px">${P1}${P2}</div>`,
    name: "row-reverse paragraphs",
    why: "the second step shows first",
  },
  {
    expect: { "#a": "review" },
    html: `<style>.rev{display:flex;flex-direction:column-reverse}</style><div id="a" class="rev">${P1}${P2}</div>`,
    name: "reverse from a stylesheet",
    why: "the sheet reverses the steps",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:flex;gap:8px"><p style="order:2">First mix the flour and the water in a bowl</p><p style="order:1">Then bake the dough for twenty minutes at most</p></div>`,
    name: "order on paragraphs",
    why: "the second step shows first",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;gap:8px"><button type="button" style="order:3">Manage settings</button><button type="button" style="order:1">Reject all cookies</button><button type="button" style="order:2">Accept all cookies</button></div>`,
    name: "cookie banner buttons",
    why: "buttons in a group are not a reading sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse;gap:8px"><div><h3>Individual plan</h3><p>One account for one person, cancel any time</p><a href="/buy/1">Get started</a></div><div><h3>Student plan</h3><p>Half price for students at accredited schools</p><a href="/buy/2">Get started</a></div></div>`,
    name: "plan cards",
    why: "independent cards with their own heading and action",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:grid;grid-template-columns:1fr 1fr"><p style="grid-column:2;grid-row:1">First mix the flour and the water in a bowl</p><p style="grid-column:1;grid-row:1">Then bake the dough for twenty minutes at most</p></div>`,
    name: "grid placement swaps paragraphs",
    why: "the second paragraph sits on the left",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-columns:1fr 1fr"><p style="grid-column:1">First mix the flour and the water in a bowl</p><p style="grid-column:2">Then bake the dough for twenty minutes at most</p></div>`,
    name: "grid placement in source order",
    why: "explicit placement that matches the source",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-columns:200px 1fr"><p style="grid-column:2;grid-row:1">Written by our correspondent in Paris</p><figure style="grid-column:1;grid-row:1;margin:0"><img alt="" width="200" height="100"><span>Photo by the news agency in Paris</span></figure></div>`,
    name: "mediapart.fr: a figure with a credit placed beside the byline",
    why: "html defines a figure as content that can move without changing the meaning of the page",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-columns:200px 1fr"><p style="grid-column:2;grid-row:1">Written by our correspondent in Paris</p><div role="figure" style="grid-column:1;grid-row:1;margin:0"><img alt="" width="200" height="100"><span>Photo by the news agency in Paris</span></div></div>`,
    name: "a figure by role beside the byline",
    why: "the role says the same as the element",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-columns:200px 1fr"><p style="grid-column:2;grid-row:1">Written by our correspondent in Paris</p><div style="grid-column:1;grid-row:1"><figure style="margin:0"><img alt="" width="200" height="100"><span>Photo by the news agency in Paris</span></figure></div></div>`,
    name: "a box that holds only a figure",
    why: "the box moves nothing but the figure",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse"><div>First melt the butter in a pan<figure style="margin:0"><img alt="" width="100" height="50"></figure></div><div>Then add the flour and stir well<figure style="margin:0"><img alt="" width="100" height="50"></figure></div></div>`,
    name: "two steps that each hold a figure",
    why: "the steps move with their own words, and those have an order",
  },
  {
    expect: { "#a": "review" },
    html: `<div id="a" style="display:grid;grid-template-columns:200px 1fr"><p style="grid-column:2;grid-row:1">Written by our correspondent in Paris</p><div style="grid-column:1;grid-row:1;margin:0"><img alt="" width="200" height="100"><span>Photo by the news agency in Paris</span></div></div>`,
    name: "a photo with a credit in a plain box",
    why: "nothing says that the box stands on its own",
  },
  {
    expect: { "#a": "none" },
    html: `<button id="a" type="button" style="display:flex;flex-direction:row-reverse;gap:4px"><svg width="12" height="12" aria-hidden="true"><path d="M0 0h12v12z"/></svg><span>Next page</span></button>`,
    name: "icon after label",
    why: "an icon is not part of a reading sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:row-reverse"><img src="${PIXEL}" width="40" height="40" alt="Team photo"><p>We build tools for teams who care about the details</p></div>`,
    name: "image and text swap",
    why: "a responsive media swap does not change the meaning",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" class="flex flex-col-reverse sm:flex-row sm:justify-end" style="display:flex;flex-direction:column-reverse"><button type="button">Cancel</button><button type="button">Continue</button></div>`,
    name: "shadcn dialog footer",
    why: "two buttons are not a sequence",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;flex-direction:column-reverse"><h3>Accessible tables in practice</h3><p>Published on November 21, 2026</p></div>`,
    name: "heading first, eyebrow above",
    why: "the heading leads in the source on purpose",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:grid;grid-template-areas:'side main';grid-template-columns:100px 1fr"><main style="grid-area:main"><p>The main content of the page goes here today</p></main><aside style="grid-area:side"><p>Related links and other helpful things</p></aside></div>`,
    name: "sidebar placed left of main",
    why: "the order of main and a sidebar does not affect meaning",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" dir="rtl" style="display:flex;gap:8px">${P1}${P2}</div>`,
    name: "right to left row",
    why: "the visual order follows the writing direction",
  },
  {
    expect: { "#a": "none" },
    html: `<div id="a" style="display:flex;order:0;gap:8px">${STEPS}</div>`,
    name: "no reorder",
    why: "source and visual order match",
  },
];

const SUITES = {
  "review-3": {
    "autocomplete-missing": AUTOCOMPLETE_MISSING,
    "clipped-text": CLIPPED_TEXT,
    "empty-th": EMPTY_TH,
    "generic-title": GENERIC_TITLE,
    "meaningful-sequence": MEANINGFUL_SEQUENCE,
  },
} satisfies Readonly<
  Record<string, Readonly<Record<string, readonly EdgeCase[]>>>
>;

export { SUITES };
