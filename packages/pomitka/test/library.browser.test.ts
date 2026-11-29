import { describe, expect, it } from "vitest";

import { RULES } from "../src/rules";
import { auditNow } from "./edges";

const SR_ONLY =
  "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0";

const STATIC = RULES.filter(
  (rule) => rule.scope === "element" || rule.scope === "page"
);

const QUIET = new Set([
  "alt-quality",
  "autocomplete-missing",
  "autoplay-loop",
  "bypass",
  "clipped-text",
  "descriptive-labels",
  "empty-th",
  "error-suggestion",
  "generic-title",
  "heading-order",
  "lang-script",
  "link-purpose",
  "meaningful-sequence",
  "required-marker",
  "same-name-links",
  "sensory-instructions",
  "table-headers",
  "th-scope",
]);

const QUIET_RULES = RULES.filter((rule) => QUIET.has(rule.meta.id));

const LIBRARY: readonly (readonly [string, string])[] = [
  [
    "shadcn dialog close",
    '<button type="button"><svg width="15" height="15" aria-hidden="true"><path d="M0 0h15v15z"/></svg><span class="sr-only">Close</span></button>',
  ],
  [
    "radix tabs",
    '<div role="tablist" aria-orientation="horizontal" tabindex="0" data-orientation="horizontal" style="outline:none"><button type="button" role="tab" aria-selected="true" aria-controls="radix-:r1:-content-a" data-state="active" id="radix-:r1:-trigger-a" tabindex="-1">Account</button><button type="button" role="tab" aria-selected="false" aria-controls="radix-:r1:-content-b" data-state="inactive" id="radix-:r1:-trigger-b" tabindex="-1">Password</button></div><div data-state="active" role="tabpanel" aria-labelledby="radix-:r1:-trigger-a" id="radix-:r1:-content-a" tabindex="0">Account settings</div>',
  ],
  [
    "radix checkbox",
    '<button type="button" role="checkbox" aria-checked="false" data-state="unchecked" value="on" id="terms" style="width:16px;height:16px;box-shadow:0 0 0 1px #18181b"></button><label for="terms">Accept terms</label>',
  ],
  [
    "radix switch",
    '<button type="button" role="switch" aria-checked="true" data-state="checked" value="on" id="airplane" style="width:32px;height:18px;background:#18181b"><span data-state="checked" style="display:block;width:16px;height:16px;background:#fff"></span></button><label for="airplane">Airplane mode</label>',
  ],
  [
    "radix slider",
    '<span dir="ltr" data-orientation="horizontal" aria-disabled="false" style="position:relative;display:flex;width:200px;height:20px"><span data-orientation="horizontal" style="flex:1;height:4px;background:#e4e4e7"><span style="display:block;width:50%;height:4px;background:#18181b"></span></span><span style="position:absolute;left:50%"><span role="slider" aria-valuemin="0" aria-valuemax="100" aria-orientation="horizontal" data-orientation="horizontal" tabindex="0" aria-valuenow="50" aria-label="Volume" style="display:block;width:16px;height:16px;background:#fff;box-shadow:0 0 0 1px #18181b"></span></span></span>',
  ],
  [
    "radix select labelled",
    '<label id="fl" for="fr">Fruit</label><button type="button" role="combobox" id="fr" aria-controls="radix-:r3:" aria-expanded="false" aria-autocomplete="none" dir="ltr" data-state="closed" data-placeholder=""><span style="pointer-events:none">Select a fruit</span><svg width="15" height="15" aria-hidden="true"><path d="M0 0h15v15z"/></svg></button>',
  ],
  [
    "radix dropdown menu",
    '<div role="menu" aria-orientation="vertical" data-state="open" tabindex="-1" data-orientation="vertical"><div role="menuitem" tabindex="-1" data-orientation="vertical" style="padding:6px 8px;font:14px/20px sans-serif">Profile</div><div role="separator" aria-orientation="horizontal" style="height:1px;background:#e4e4e7"></div><div role="group"><div role="menuitemcheckbox" aria-checked="true" tabindex="-1" style="padding:6px 8px;font:14px/20px sans-serif">Status bar</div></div><div role="menuitemradio" aria-checked="false" tabindex="-1" style="padding:6px 8px;font:14px/20px sans-serif">Top</div></div>',
  ],
  [
    "radix accordion",
    '<div data-orientation="vertical"><div data-state="closed" data-orientation="vertical"><h3 data-orientation="vertical" data-state="closed"><button type="button" aria-controls="radix-:r5:" aria-expanded="false" data-state="closed" data-orientation="vertical" id="radix-:r4:" data-radix-collection-item="">Is it accessible?</button></h3><div data-state="closed" id="radix-:r5:" hidden role="region" aria-labelledby="radix-:r4:" data-orientation="vertical"></div></div></div>',
  ],
  [
    "radix radiogroup",
    '<div role="radiogroup" aria-required="false" dir="ltr" tabindex="0" style="outline:none"><button type="button" role="radio" aria-checked="true" data-state="checked" value="default" id="r1" tabindex="-1" style="width:16px;height:16px;box-shadow:0 0 0 1px #18181b"><span data-state="checked"></span></button><label for="r1">Default</label></div>',
  ],
  [
    "mui textfield",
    '<div><label data-shrink="false" for=":r0:" id=":r0:-label">Name</label><div style="position:relative"><input aria-invalid="false" id=":r0:" type="text" value=""><fieldset aria-hidden="true" style="position:absolute;inset:0;margin:0;pointer-events:none"><legend style="visibility:hidden;max-width:0.01px"><span>Name</span></legend></fieldset></div></div>',
  ],
  [
    "mui select",
    '<label id="sl">Age</label><div tabindex="0" role="combobox" aria-controls=":r1:" aria-expanded="false" aria-haspopup="listbox" aria-labelledby="sl sv" id="sv">Ten</div><input aria-invalid="false" aria-hidden="true" tabindex="-1" value="10" style="opacity:0;position:absolute;bottom:0;left:0;pointer-events:none;width:100%;box-sizing:border-box">',
  ],
  [
    "mui checkbox",
    '<span style="position:relative;display:inline-flex;padding:9px"><input type="checkbox" data-indeterminate="false" aria-label="Checkbox demo" style="opacity:0;position:absolute;top:0;left:0;width:100%;height:100%;margin:0;cursor:inherit"><svg focusable="false" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" data-testid="CheckBoxOutlineBlankIcon"><path d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg></span>',
  ],
  [
    "mui v4 autocomplete",
    '<div role="combobox" aria-expanded="false"><label for="cb" id="cb-label">Combo box</label><div><input aria-invalid="false" autocomplete="off" id="cb" type="text" aria-autocomplete="list" autocapitalize="none" spellcheck="false" value=""></div></div>',
  ],
  [
    "mui tabs",
    '<div role="tablist"><button tabindex="0" type="button" role="tab" aria-selected="true" id="simple-tab-0" aria-controls="simple-tabpanel-0">Item One<span></span></button><button tabindex="-1" type="button" role="tab" aria-selected="false" id="simple-tab-1" aria-controls="simple-tabpanel-1">Item Two<span></span></button></div><div role="tabpanel" id="simple-tabpanel-0" aria-labelledby="simple-tab-0">One</div><div role="tabpanel" hidden id="simple-tabpanel-1" aria-labelledby="simple-tab-1"></div>',
  ],
  [
    "mui rating",
    '<span role="radiogroup" style="display:inline-flex"><label for=":ra:"><span><svg aria-hidden="true" width="24" height="24"><path d="M0 0h24v24z"/></svg></span><span class="sr-only">1 Star</span></label><input class="sr-only" type="radio" value="1" id=":ra:" name="rating"><label for=":rb:"><span><svg aria-hidden="true" width="24" height="24"><path d="M0 0h24v24z"/></svg></span><span class="sr-only">2 Stars</span></label><input class="sr-only" type="radio" value="2" id=":rb:" name="rating" checked></span>',
  ],
  [
    "headless switch",
    '<button id="headlessui-switch-:r2:" role="switch" type="button" tabindex="0" aria-checked="false" data-headlessui-state="" style="width:44px;height:24px;background:#e5e7eb"><span class="sr-only">Enable notifications</span><span aria-hidden="true" style="display:block;width:20px;height:20px;background:#fff"></span></button>',
  ],
  [
    "headless listbox",
    '<label id="headlessui-label-:r0:">Assignee</label><button id="headlessui-listbox-button-:r1:" type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="headlessui-label-:r0: headlessui-listbox-button-:r1:" data-headlessui-state=""><span>Wade Cooper</span><svg aria-hidden="true" width="20" height="20"><path d="M0 0h20v20z"/></svg></button>',
  ],
  [
    "headless combobox",
    '<label id="headlessui-label-:r4:" for="headlessui-combobox-input-:r3:">Person</label><input id="headlessui-combobox-input-:r3:" role="combobox" type="text" aria-expanded="false" aria-autocomplete="list" aria-labelledby="headlessui-label-:r4:" data-headlessui-state="" value="">',
  ],
  [
    "headless tabs",
    '<div role="tablist" aria-orientation="horizontal"><button id="headlessui-tabs-tab-:r1:" role="tab" type="button" aria-selected="true" tabindex="0" aria-controls="headlessui-tabs-panel-:r3:" data-headlessui-state="selected" data-selected="">Recent</button></div><div id="headlessui-tabs-panel-:r3:" role="tabpanel" tabindex="0" aria-labelledby="headlessui-tabs-tab-:r1:">Posts</div>',
  ],
  [
    "react aria date segments",
    '<div role="group" aria-labelledby="rl" id="rg"><span id="rl">Event date</span><div role="presentation" style="display:inline-flex"><div role="spinbutton" aria-valuenow="11" aria-valuetext="11 – November" aria-valuemin="1" aria-valuemax="12" aria-label="month, " aria-labelledby="rg" aria-describedby="" contenteditable="true" spellcheck="false" autocorrect="off" enterkeyhint="next" inputmode="numeric" tabindex="0" data-placeholder="">11</div><span aria-hidden="true">/</span><div role="spinbutton" aria-valuenow="20" aria-valuetext="20" aria-valuemin="1" aria-valuemax="30" aria-label="day, " aria-labelledby="rg" contenteditable="true" spellcheck="false" inputmode="numeric" tabindex="0">20</div></div></div>',
  ],
  [
    "react aria radio",
    '<div role="radiogroup" aria-labelledby="pl" aria-orientation="vertical"><span id="pl">Favorite pet</span><label><span style="border:0;clip:rect(0 0 0 0);clip-path:inset(50%);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap"><input type="radio" name="pets" value="dog" tabindex="0"></span>Dog</label><label><span style="border:0;clip:rect(0 0 0 0);clip-path:inset(50%);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap"><input type="radio" name="pets" value="cat" tabindex="-1"></span>Cat</label></div>',
  ],
  [
    "react aria switch",
    '<label><span style="border:0;clip:rect(0 0 0 0);clip-path:inset(50%);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap"><input type="checkbox" role="switch" value="" tabindex="0"></span><div style="width:30px;height:18px;background:#18181b"></div>Low power mode</label>',
  ],
  [
    "react aria slider",
    '<div role="group" aria-labelledby="ol"><label id="ol">Opacity</label><output for="oi" aria-live="off">30</output><div style="position:relative;width:200px;height:20px"><div style="position:absolute;left:30%;width:16px;height:16px;background:#18181b"><div style="border:0;clip:rect(0 0 0 0);clip-path:inset(50%);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px;white-space:nowrap"><input tabindex="0" id="oi" aria-labelledby="ol" type="range" min="0" max="100" step="1" aria-orientation="horizontal" value="30"></div></div></div></div>',
  ],
  [
    "react aria grid",
    '<div role="grid" aria-label="Files" aria-multiselectable="true" tabindex="0" aria-rowcount="2" aria-colcount="2"><div role="rowgroup"><div role="row" aria-rowindex="1"><div role="columnheader" aria-colindex="1">Name</div><div role="columnheader" aria-colindex="2">Type</div></div></div><div role="rowgroup"><div role="row" aria-rowindex="2" aria-selected="false" tabindex="-1"><div role="rowheader" aria-colindex="1">Games</div><div role="gridcell" aria-colindex="2">Folder</div></div></div></div>',
  ],
  [
    "shadcn breadcrumb",
    '<nav aria-label="breadcrumb"><ol style="display:flex;list-style:none"><li><a href="/">Home</a></li><li role="presentation" aria-hidden="true"><svg width="14" height="14"><path d="M0 0h14v14z"/></svg></li><li><span role="link" aria-disabled="true" aria-current="page">Breadcrumb</span></li></ol></nav>',
  ],
  [
    "shadcn pagination",
    '<nav role="navigation" aria-label="pagination"><ul style="display:flex;list-style:none"><li><a aria-label="Go to previous page" href="#p" style="display:inline-flex;height:36px;padding:0 10px"><svg aria-hidden="true" width="16" height="16"><path d="M0 0h16v16z"/></svg><span>Previous</span></a></li><li><a aria-current="page" href="#1" style="display:inline-flex;width:36px;height:36px">1</a></li><li><span aria-hidden="true"><svg width="16" height="16"><path d="M0 0h16v16z"/></svg><span class="sr-only">More pages</span></span></li></ul></nav>',
  ],
  [
    "shadcn carousel labelled",
    '<div role="region" aria-roledescription="carousel" aria-label="Featured"><div style="overflow:hidden"><div style="display:flex"><div role="group" aria-roledescription="slide" style="min-width:100%">1</div></div></div><button><svg aria-hidden="true" width="16" height="16"><path d="M0 0h16v16z"/></svg><span class="sr-only">Previous slide</span></button></div>',
  ],
  [
    "sonner toaster",
    '<section aria-label="Notifications alt+T" tabindex="-1" aria-live="polite" aria-relevant="additions text" aria-atomic="false"><ol dir="ltr" tabindex="-1" data-sonner-toaster="true"></ol></section>',
  ],
  [
    "radix toast viewport",
    '<div role="region" aria-label="Notifications (F8)" tabindex="-1" style="pointer-events:none"><ol tabindex="-1"></ol></div>',
  ],
  [
    "radix tooltip",
    '<button data-state="delayed-open" aria-describedby="radix-:rC:">Hover</button><div data-side="top"><span>Add to library</span><span id="radix-:rC:" role="tooltip" style="position:absolute;border:0;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;word-wrap:normal">Add to library</span></div>',
  ],
  [
    "radix navigation menu",
    '<nav aria-label="Main" data-orientation="horizontal" dir="ltr"><div style="position:relative"><ul data-orientation="horizontal" dir="ltr" style="display:flex;list-style:none"><li><button id="radix-:R1:-trigger-radix-:R2:" data-state="closed" aria-expanded="false" aria-controls="radix-:R1:-content-radix-:R2:">Getting started</button></li><li><a href="/docs" data-radix-collection-item="">Documentation</a></li></ul></div></nav>',
  ],
  [
    "next route announcer",
    '<next-route-announcer style="position:absolute"><p aria-live="assertive" id="__next-route-announcer__" role="alert" style="position:absolute;border:0;height:1px;margin:-1px;padding:0;width:1px;clip:rect(0 0 0 0);overflow:hidden;white-space:nowrap;word-wrap:normal"></p></next-route-announcer>',
  ],
  ["span role text", '<h1><span role="text">Hello<br>World</span></h1>'],
  [
    "span aria-label in button",
    '<button><span aria-label="Close">×</span></button>',
  ],
  [
    "badge aria-label",
    '<a href="/inbox">Inbox <span aria-label="3 unread" style="background:#18181b;color:#fff">3</span></a>',
  ],
  [
    "svg spinner status",
    '<svg role="status" aria-label="Loading" width="16" height="16"><path d="M0 0h16v16z"/></svg>',
  ],
  [
    "table empty corner th",
    '<table><thead><tr><th></th><th scope="col">Q1</th></tr></thead><tbody><tr><th scope="row">Revenue</th><td>1</td></tr></tbody></table>',
  ],
  [
    "dl div wrappers",
    "<dl><div><dt>Name</dt><dd>Ada</dd></div><div><dt>Role</dt><dd>Admin</dd></div></dl>",
  ],
  [
    "ul role list",
    '<ul role="list" style="list-style:none"><li>One</li><li>Two</li></ul>',
  ],
  [
    "peer sr-only checkbox",
    '<input type="checkbox" class="sr-only" id="pc"><label for="pc" style="display:inline-block;width:44px;height:24px;background:#e5e7eb"><span class="sr-only">Toggle</span></label>',
  ],
  [
    "skip link",
    '<a href="#main" class="sr-only">Skip to content</a><main id="main" tabindex="-1">Body</main>',
  ],
  [
    "input otp",
    '<div style="position:relative"><input autocomplete="one-time-code" inputmode="numeric" pattern="^\\d+$" maxlength="6" aria-label="One-time code" data-input-otp="true" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;color:transparent;background:transparent;caret-color:transparent;border:0;outline:0;font-size:40px" value=""><div style="display:flex;gap:4px"><div style="width:36px;height:36px;box-shadow:0 0 0 1px #e4e4e7"></div></div></div>',
  ],
  [
    "gradient text",
    '<h1 style="background:linear-gradient(90deg,#111,#333);-webkit-background-clip:text;background-clip:text;color:transparent">Gradient heading</h1>',
  ],
  [
    "muted text",
    '<p style="color:#71717a;background:#fff">Muted foreground</p>',
  ],
  [
    "disabled faded button",
    '<button disabled style="opacity:.5;color:#18181b">Save</button>',
  ],
  [
    "email field",
    '<label>Email<input type="email" autocomplete="email" name="email" required aria-describedby="hint"></label><p id="hint">We never share it.</p>',
  ],
  [
    "fa icon",
    '<a href="/s"><i class="fa fa-star" aria-hidden="true"></i> Star</a>',
  ],
  [
    "svg logo role img",
    '<a href="/"><svg role="img" aria-label="Acme" width="20" height="20"><title>Acme</title><path d="M0 0h20v20z"/></svg></a>',
  ],
  [
    "select with empty option",
    '<label for="so">Country</label><select id="so"><option value="">Choose</option><option>UA</option></select>',
  ],
  [
    "vaul drawer",
    '<div role="dialog" aria-describedby="radix-:r9:" aria-labelledby="radix-:r8:" data-state="open" tabindex="-1"><h2 id="radix-:r8:">Move goal</h2><p id="radix-:r9:">Set your daily goal.</p></div>',
  ],
  [
    "cmdk",
    `<div cmdk-root=""><label cmdk-label="" for=":r1:" id=":r0:" style="${SR_ONLY}">Command menu</label><input cmdk-input="" autocomplete="off" autocorrect="off" spellcheck="false" aria-autocomplete="list" role="combobox" aria-expanded="true" aria-controls=":r2:" aria-labelledby=":r0:" id=":r1:" type="text" value=""><div cmdk-list="" role="listbox" tabindex="-1" aria-label="Suggestions" id=":r2:"><div cmdk-list-sizer=""><div cmdk-group="" role="presentation"><div cmdk-group-heading="" aria-hidden="true" id=":r3:">Suggestions</div><div cmdk-group-items="" role="group" aria-labelledby=":r3:"><div cmdk-item="" role="option" aria-disabled="false" aria-selected="true" data-selected="true" id=":r4:">Calendar</div></div></div></div></div></div>`,
  ],
  [
    "radix scroll area",
    `<div dir="ltr" style="position:relative;overflow:hidden;height:100px"><div data-radix-scroll-area-viewport="" style="overflow-x:hidden;overflow-y:scroll;height:100%"><div style="min-width:100%;display:table"><p>${"Long text. ".repeat(80)}</p></div></div></div>`,
  ],
  [
    "react aria listbox",
    '<div role="listbox" aria-label="Animals" tabindex="-1" data-orientation="vertical"><div role="option" aria-selected="false" tabindex="-1" data-key="a" style="padding:6px 8px;font:14px/20px sans-serif">Aardvark</div><div role="option" aria-selected="true" tabindex="0" data-key="c" style="padding:6px 8px;font:14px/20px sans-serif">Cat</div></div>',
  ],
  [
    "mui alert",
    '<div role="alert" style="display:flex;background:#fdeded;color:#5f2120"><div><svg focusable="false" aria-hidden="true" width="22" height="22"><path d="M0 0h22v22z"/></svg></div><div>This is an error alert.</div></div>',
  ],
  [
    "mui chip delete",
    '<div role="button" tabindex="0" style="display:inline-flex;background:#ebebeb;color:rgba(0,0,0,.87);border-radius:16px;height:32px;padding:0 12px"><span>Deletable</span><svg focusable="false" aria-hidden="true" width="18" height="18" data-testid="CancelIcon"><path d="M0 0h18v18z"/></svg></div>',
  ],
  [
    "radix menu sized",
    '<div role="menu" aria-orientation="vertical" data-state="open" tabindex="-1" style="padding:4px;width:200px"><div role="menuitem" tabindex="-1" style="padding:6px 8px;font-size:14px;line-height:20px">Profile</div><div role="menuitem" tabindex="-1" style="padding:6px 8px;font-size:14px;line-height:20px">Billing</div></div>',
  ],
  [
    "pagination sized",
    '<nav aria-label="pagination"><ul style="display:flex;gap:4px;list-style:none"><li><a aria-current="page" href="#1" style="display:inline-flex;width:36px;height:36px">1</a></li><li><a href="#2" style="display:inline-flex;width:36px;height:36px">2</a></li></ul></nav>',
  ],
  [
    "radix focus guards",
    '<span data-radix-focus-guard="" tabindex="0" style="outline:none;opacity:0;position:fixed;pointer-events:none"></span><div role="dialog" aria-label="Edit" data-state="open"><button>Save</button></div><span data-radix-focus-guard="" tabindex="0" style="outline:none;opacity:0;position:fixed;pointer-events:none"></span>',
  ],
  [
    "mui sentinels",
    '<div tabindex="0" data-testid="sentinelStart"></div><div role="presentation"><div role="dialog" aria-labelledby="mt"><h2 id="mt">Title</h2><button>OK</button></div></div><div tabindex="0" data-testid="sentinelEnd"></div>',
  ],
  [
    "headless focus guard",
    '<button type="button" data-headlessui-focus-guard="true" aria-hidden="true" style="position:fixed;top:1px;left:1px;width:1px;height:0;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0"></button>',
  ],
  [
    "hero video",
    '<video autoplay muted loop playsinline width="320" height="180" src="data:video/mp4;base64,AAAA"></video>',
  ],
  [
    "video controls no track",
    '<video controls width="320" height="180" src="data:video/mp4;base64,AAAA"></video>',
  ],
  [
    "aria 1.1 combobox",
    '<label id="l11">State</label><div role="combobox" aria-expanded="false" aria-owns="lb11" aria-haspopup="listbox" aria-labelledby="l11"><input type="text" aria-autocomplete="list" aria-controls="lb11" aria-labelledby="l11"></div><ul role="listbox" id="lb11" aria-labelledby="l11" hidden></ul>',
  ],
  [
    "details summary",
    "<details><summary>More</summary><p>Hidden text</p></details>",
  ],
  [
    "toggle pressed",
    '<button aria-pressed="false" aria-label="Bold"><svg aria-hidden="true" width="16" height="16"><path d="M0 0h16v16z"/></svg></button>',
  ],
  [
    "overlay text on image",
    '<div style="position:relative;width:300px;height:150px;background:#333 url(data:image/gif;base64,R0lGODlhAQABAAAAACw=)"><div style="position:absolute;inset:0;background:rgba(0,0,0,.5)"></div><p style="position:relative;color:#fff">Caption on photo</p></div>',
  ],
  [
    "svg text label",
    '<svg width="200" height="40"><text x="0" y="20" fill="#999">Chart label</text></svg>',
  ],
  [
    "iframe titled",
    '<iframe title="Map" width="200" height="100" srcdoc="<p>map</p>"></iframe>',
  ],
  [
    "anchor role button",
    '<a role="button" tabindex="0" style="display:inline-block;padding:8px 12px">Open</a>',
  ],
  [
    "native dialog",
    '<dialog open aria-labelledby="dh"><h2 id="dh">Hi</h2><form method="dialog"><button>Close</button></form></dialog>',
  ],
  [
    "required star",
    '<label for="rq">Name <span aria-hidden="true" style="color:#dc2626">*</span></label><input id="rq" required aria-required="true">',
  ],
  [
    "select multiple",
    '<label for="sm">Tags</label><select id="sm" multiple><optgroup label="A"><option>a1</option></optgroup></select>',
  ],
  [
    "output for",
    '<input id="oa" type="number" aria-label="a" value="1"> + <output for="oa" aria-live="polite">1</output>',
  ],
  [
    "table caption scope",
    '<table><caption>Plans</caption><tr><th scope="col">Plan</th><th scope="col">Price</th></tr><tr><td>Pro</td><td>$10</td></tr></table>',
  ],
  [
    "progress labelled",
    '<label for="pg">Upload</label><progress id="pg" value="30" max="100"></progress>',
  ],
  [
    "role img emoji",
    '<p>Done <span role="img" aria-label="party">🎉</span></p>',
  ],
  [
    "kbd hint",
    '<button aria-keyshortcuts="Control+K">Search <kbd aria-hidden="true">⌘K</kbd></button>',
  ],
  ["aria-describedby empty", '<input aria-label="Name" aria-describedby="">'],
  [
    "switch input role",
    '<label><input type="checkbox" role="switch" checked> Wi-Fi</label>',
  ],
  [
    "tree",
    '<ul role="tree" aria-label="Files"><li role="treeitem" aria-expanded="true" aria-selected="false" tabindex="0" style="padding:6px">src<ul role="group"><li role="treeitem" aria-selected="false" tabindex="-1" style="padding:6px">index.ts</li></ul></li></ul>',
  ],
  [
    "menubar",
    '<div role="menubar" aria-label="App"><button role="menuitem" aria-haspopup="menu" aria-expanded="false" style="padding:6px 12px">File</button><button role="menuitem" aria-haspopup="menu" aria-expanded="false" style="padding:6px 12px">Edit</button></div>',
  ],
  [
    "toolbar",
    '<div role="toolbar" aria-label="Format" aria-orientation="horizontal"><button aria-pressed="true" style="width:32px;height:32px">B</button><button aria-pressed="false" style="width:32px;height:32px">I</button></div>',
  ],
  [
    "meter",
    '<label id="ml">Disk</label><div role="meter" aria-labelledby="ml" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100" style="width:100px;height:8px;background:#e4e4e7"></div>',
  ],
  [
    "feed article",
    '<div role="feed" aria-busy="false"><article aria-posinset="1" aria-setsize="-1" aria-labelledby="fa">x<h3 id="fa">Post</h3></article></div>',
  ],
  [
    "shadcn sidebar link",
    '<ul data-sidebar="menu" style="list-style:none"><li data-sidebar="menu-item"><a data-sidebar="menu-button" data-active="true" href="/inbox" style="display:flex;height:32px;padding:0 8px;align-items:center"><svg aria-hidden="true" width="16" height="16"><path d="M0 0h16v16z"/></svg><span>Inbox</span></a></li></ul>',
  ],
  [
    "radix select open",
    '<label for="fr2">Fruit</label><button type="button" role="combobox" id="fr2" aria-controls="radix-:r9:" aria-expanded="true" aria-autocomplete="none" data-state="open"><span>Apple</span></button><div role="listbox" id="radix-:r9:" data-state="open" tabindex="-1" style="padding:4px;width:200px"><div role="option" aria-labelledby="ro1" aria-selected="true" data-state="checked" tabindex="-1" style="padding:6px 8px"><span id="ro1">Apple</span></div><div role="option" aria-labelledby="ro2" aria-selected="false" tabindex="-1" style="padding:6px 8px"><span id="ro2">Banana</span></div></div>',
  ],
  [
    "headless ui focus guard",
    '<button type="button" data-headlessui-focus-guard="true" aria-hidden="true" style="position:fixed;top:1px;left:1px;width:1px;height:0;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0"></button><button>Open</button>',
  ],
  [
    "shadcn select open",
    '<label for="s">Fruit</label><button id="s" role="combobox" aria-controls="p" aria-expanded="true">Apple</button><div role="listbox" id="p"><div role="option" aria-selected="true" style="padding:6px 8px;font:14px/20px sans-serif">Apple</div><div role="option" aria-selected="false" style="padding:6px 8px;font:14px/20px sans-serif">Pear</div></div>',
  ],
  [
    "mui v4 autocomplete",
    '<div role="combobox" aria-expanded="false"><label for="cb">Combo box</label><input id="cb" aria-autocomplete="list"></div>',
  ],
  ["voiceover role text", '<h1><span role="text">Hello<br>World</span></h1>'],
  [
    "badge label in link",
    '<a href="/inbox">Inbox <span aria-label="3 unread">3</span></a>',
  ],
  [
    "icon label in button",
    '<button><span aria-label="close">×</span></button>',
  ],
  [
    "slider with valuetext",
    '<div role="slider" tabindex="0" aria-label="Size" aria-valuetext="Medium" style="width:24px;height:24px">M</div>',
  ],
  [
    "image button wrapped in label",
    '<label>Search <input type="image" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="24" height="24"></label>',
  ],
  [
    "image button with label for",
    '<label for="ib">Search</label><input id="ib" type="image" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="24" height="24">',
  ],
  [
    "aria-actions",
    '<div role="grid" aria-label="Files"><div role="row" aria-actions="del"><div role="gridcell">Report</div></div></div><button id="del">Delete</button>',
  ],
  [
    "splide slides",
    '<section aria-label="Slides" aria-roledescription="carousel"><div style="overflow:hidden"><ul role="presentation" style="display:flex;list-style:none"><li role="group" aria-roledescription="slide" aria-label="1 of 2" style="min-width:100%">One</li><li role="group" aria-roledescription="slide" aria-label="2 of 2" style="min-width:100%">Two</li></ul></div><ul role="tablist" aria-label="Select a slide"><li role="presentation"><button role="tab" aria-selected="true" aria-label="Go to slide 1" style="width:24px;height:24px"></button></li></ul></section>',
  ],
  [
    "chakra switch",
    '<label style="display:inline-flex"><input type="checkbox" role="switch" class="sr-only" checked><span aria-hidden="true" style="display:inline-block;width:34px;height:20px;background:#3182ce"></span><span>Email alerts</span></label>',
  ],
  [
    "ant menu",
    '<ul role="menu" tabindex="0" data-menu-list="true" style="list-style:none"><li role="menuitem" tabindex="-1" style="padding:8px 16px">Navigation One</li><li role="menuitem" tabindex="-1" style="padding:8px 16px">Navigation Two</li></ul>',
  ],
  [
    "ant select",
    '<label for="as">City</label><div style="display:inline-flex"><span><input type="search" id="as" autocomplete="off" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-owns="as_list" aria-autocomplete="list" aria-controls="as_list" readonly unselectable="on" value=""></span><span>Lucy</span></div>',
  ],
  [
    "ant tabs",
    '<div role="tablist" aria-orientation="horizontal"><div data-node-key="1"><div role="tab" aria-selected="true" aria-controls="t-panel-1" id="t-tab-1" tabindex="0" style="padding:12px 0">Tab 1</div></div></div><div role="tabpanel" tabindex="0" aria-hidden="false" aria-labelledby="t-tab-1" id="t-panel-1">Content</div>',
  ],
  [
    "mui autocomplete list",
    '<ul role="listbox" id="ac-listbox" aria-labelledby="ac-label" style="list-style:none"><li id="ac-label">Movies</li><li tabindex="-1" role="option" id="ac-option-0" aria-disabled="false" aria-selected="false" style="padding:6px 16px">The Godfather</li></ul>',
  ],
  [
    "react aria table",
    '<table role="grid" aria-label="Files" tabindex="0" aria-rowcount="2"><thead role="rowgroup"><tr role="row" aria-rowindex="1"><th role="columnheader" tabindex="-1" aria-colindex="1">Name</th></tr></thead><tbody role="rowgroup"><tr role="row" tabindex="-1" aria-rowindex="2"><td role="rowheader" tabindex="-1" aria-colindex="1">Games</td></tr></tbody></table>',
  ],
  [
    "bootstrap nav tabs",
    '<ul class="nav nav-tabs" role="tablist" style="list-style:none;display:flex"><li class="nav-item" role="presentation"><button class="nav-link active" id="home-tab" type="button" role="tab" aria-controls="home" aria-selected="true">Home</button></li></ul><div id="home" role="tabpanel" aria-labelledby="home-tab">Home body</div>',
  ],
  [
    "headless disclosure",
    '<h3><button id="headlessui-disclosure-button-:r1:" type="button" aria-expanded="false" data-headlessui-state="">What is your refund policy?</button></h3>',
  ],
  [
    "shadcn data table",
    '<div class="rounded-md border"><table class="w-full caption-bottom text-sm"><thead><tr class="border-b"><th class="h-10 px-2 text-left align-middle font-medium"><button type="button" role="checkbox" aria-checked="false" aria-label="Select all" style="width:16px;height:16px;box-shadow:0 0 0 1px #18181b"></button></th><th class="h-10 px-2 text-left">Status</th><th class="h-10 px-2 text-left">Email</th><th class="h-10 px-2"></th></tr></thead><tbody><tr class="border-b"><td class="p-2"><button type="button" role="checkbox" aria-checked="false" aria-label="Select row" style="width:16px;height:16px;box-shadow:0 0 0 1px #18181b"></button></td><td class="p-2">success</td><td class="p-2 lowercase">ken99@example.com</td><td class="p-2"><button type="button" aria-haspopup="menu" aria-expanded="false" style="width:32px;height:32px"><span class="sr-only">Open menu</span><svg width="15" height="15" aria-hidden="true"><path d="M0 0h15v15z"/></svg></button></td></tr></tbody></table></div>',
  ],
  [
    "shadcn avatar",
    '<span class="relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full" style="display:flex;width:40px;height:40px;overflow:hidden;border-radius:9999px"><img class="aspect-square h-full w-full" alt="@shadcn" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2740%27 height=%2740%27/%3E"></span>',
  ],
  [
    "shadcn login form",
    '<form class="flex flex-col gap-6"><div class="grid gap-2"><label for="email" class="text-sm font-medium">Email</label><input id="email" type="email" placeholder="m@example.com" autocomplete="email" required></div><div class="grid gap-2"><div class="flex items-center"><label for="password" class="text-sm font-medium">Password</label><a href="#" class="ml-auto text-sm underline-offset-4">Forgot your password?</a></div><input id="password" type="password" autocomplete="current-password" required></div><button type="submit">Login</button></form>',
  ],
  [
    "mui sign up",
    '<form novalidate><div class="MuiFormControl-root MuiTextField-root"><label class="MuiFormLabel-root MuiInputLabel-root" data-shrink="false" for="firstName" id="firstName-label">First Name<span aria-hidden="true" class="MuiFormLabel-asterisk"> *</span></label><div class="MuiInputBase-root MuiOutlinedInput-root"><input aria-invalid="false" autocomplete="given-name" id="firstName" name="firstName" required type="text" class="MuiInputBase-input MuiOutlinedInput-input" value=""><fieldset aria-hidden="true" class="MuiOutlinedInput-notchedOutline" style="position:absolute;inset:0;margin:0;pointer-events:none"><legend style="visibility:hidden;max-width:0.01px"><span>First Name *</span></legend></fieldset></div></div><div class="MuiFormControl-root MuiTextField-root"><label class="MuiFormLabel-root MuiInputLabel-root" for="email" id="email-label">Email Address<span aria-hidden="true"> *</span></label><div class="MuiInputBase-root"><input aria-invalid="false" autocomplete="email" id="email" name="email" required type="text" value=""></div></div><button type="submit">Sign Up</button></form>',
  ],
];

const reviewIn = async (html: string): Promise<string[]> => {
  document.body.innerHTML = `<style>.sr-only{${SR_ONLY}}</style>${html}`;

  const engine = await auditNow("aaa", QUIET_RULES);
  const found = [...engine.issues.values()].map(
    (issue) => `${issue.rule}: ${issue.el.outerHTML.slice(0, 90)}`
  );

  engine.stop();
  document.body.replaceChildren();

  return found;
};

const certainIn = async (html: string): Promise<string[]> => {
  document.body.innerHTML = `<style>.sr-only{${SR_ONLY}}</style>${html}`;

  const engine = await auditNow("aa", STATIC);
  const found = [...engine.issues.values()]
    .filter((issue) => issue.tier === "certain")
    .map((issue) => `${issue.rule}: ${issue.el.outerHTML.slice(0, 90)}`);

  engine.stop();
  document.body.replaceChildren();

  return found;
};

describe("component library markup", () => {
  it("never gets a certain finding", async () => {
    const wrong: string[] = [];

    for (const [name, html] of LIBRARY) {
      for (const finding of await certainIn(html)) {
        wrong.push(`${name} -> ${finding}`);
      }
    }

    expect(wrong).toStrictEqual([]);
  }, 120_000);
});

describe("component library markup, quiet review rules", () => {
  it("gets no finding from the quiet review rules", async () => {
    const wrong: string[] = [];

    for (const [name, html] of LIBRARY) {
      for (const finding of await reviewIn(html)) {
        wrong.push(`${name} -> ${finding}`);
      }
    }

    expect(wrong).toStrictEqual([]);
  }, 120_000);
});
