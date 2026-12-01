import { describe } from "vitest";

import { edgeSuite } from "./edges";
import type { EdgeCase } from "./edges";

const MEDIA_ALTERNATIVE: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<article><h2>Episode 12</h2><audio id="a" controls src="/e12.mp3"></audio><p>Listen to the whole episode.</p></article>',
    name: "podcast player alone",
    why: "1.2.1 asks for a transcript of prerecorded audio",
  },
  {
    expect: { "#a": "none" },
    html: '<article><h2>Episode 12</h2><audio id="a" controls src="/e12.mp3"></audio><a href="/e12">Episode notes and transcript</a></article>',
    name: "podcast with a transcript link",
    why: "the alternative sits next to the player",
  },
  {
    expect: { "#a": "none" },
    html: '<div class="relative aspect-video"><video id="a" class="absolute inset-0 h-full w-full object-cover" autoplay muted loop playsinline src="/hero.mp4"></video></div>',
    name: "tailwind hero background video",
    why: "a muted decorative loop carries no content",
  },
  {
    expect: { "#a": "review" },
    html: '<figure><video id="a" controls preload="metadata" src="/demo.mp4"><track kind="captions" src="/demo.vtt" srclang="en" label="English"></video><figcaption>Product demo</figcaption></figure>',
    name: "captioned demo without description",
    why: "captions cover 1.2.2, not what the picture shows",
  },
  {
    expect: { "#a": "none" },
    html: '<figure><video id="a" controls src="/demo.mp4"></video><figcaption>Product demo. <a href="/demo-described">Audio described version</a></figcaption></figure>',
    name: "described version linked",
    why: "a described version meets 1.2.3 and 1.2.5",
  },
];

const SENSORY_INSTRUCTIONS: readonly EdgeCase[] = [
  {
    expect: { "#a": "review" },
    html: '<div lang="en"><p id="a" class="text-sm text-muted-foreground">Click the blue button to confirm your seat.</p></div>',
    name: "colour only",
    why: "F14 and F26: a colour alone cannot be followed without sight",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><p id="a" class="text-sm text-muted-foreground">Click the <strong>Deploy</strong> button in the top right corner.</p></div>',
    name: "docs step with the button name",
    why: "G96: the control is named in text, the position is an extra hint",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><div id="a" class="rounded-lg border bg-card p-6"><h3 class="font-semibold">Create project</h3><p class="text-sm">Deploy your new project in one click. Use the button below.</p></div></div>',
    name: "shadcn card",
    why: "a card wrapping blocks is not checked, and below follows reading order",
  },
  {
    expect: { "#a": "none" },
    html: '<div lang="en"><p id="a">Our green energy plans are on the right track this year.</p></div>',
    name: "marketing prose",
    why: "no instruction, no control noun after the colour",
  },
];

const CARD = (name: string): string =>
  `<div class="rounded-xl border bg-card shadow"><div class="flex flex-col space-y-1.5 p-6"><h3 class="font-semibold leading-none tracking-tight">${name}</h3></div><div class="p-6 pt-0"><h4 class="text-sm font-medium">Includes</h4><p>Everything in the plan.</p></div></div>`;

const DESCRIPTIVE_LABELS: readonly EdgeCase[] = [
  {
    expect: {
      ".grid > :nth-child(2) h4": "none",
      ".grid > :nth-child(3) h4": "none",
    },
    html: `<h2>Plans</h2><div class="grid gap-4 md:grid-cols-3">${CARD("Hobby")}${CARD("Pro")}${CARD("Team")}</div>`,
    name: "shadcn pricing cards",
    why: "each Includes sits under its own card title",
  },
  {
    expect: { "#a": "none" },
    html: '<h2>Plans</h2><h3>Includes</h3><p>Storage</p><h3 id="a">Includes</h3><p>Seats</p>',
    name: "same heading twice in one section",
    why: "WCAG does not ask headings to be unique, and only a person can tell whether the context sets them apart",
  },
  {
    expect: { "#a": "none" },
    html: '<nav class="hidden md:flex" style="display:none"><h2>Menu</h2></nav><nav class="md:hidden"><h2 id="a">Menu</h2></nav>',
    name: "mobile and desktop copies",
    why: "only one copy is rendered",
  },
  {
    expect: { "#a": "none" },
    html: '<div class="MuiFormControl-root MuiTextField-root"><label class="MuiFormLabel-root MuiInputLabel-root" for="t" id="a">Title</label><div class="MuiInputBase-root"><input id="t" class="MuiInputBase-input" type="text"></div></div>',
    name: "mui text field named title",
    why: "a field for a title is described by Title",
  },
  {
    expect: { "#a": "review" },
    html: '<div class="grid w-full items-center gap-1.5"><label class="text-sm font-medium leading-none" for="e" id="a">Label</label><input id="e" class="flex h-9 w-full rounded-md border px-3"></div>',
    name: "shadcn field with the demo label left in",
    why: "Label is the component example text, not the field's purpose",
  },
];

const TABLE_HEADERS: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<div class="relative w-full overflow-auto"><table id="a" class="w-full caption-bottom text-sm"><thead class="[&_tr]:border-b"><tr class="border-b"><th class="h-10 px-2 text-left">Invoice</th><th class="h-10 px-2 text-left">Status</th></tr></thead><tbody><tr class="border-b"><td class="p-2">INV001</td><td class="p-2">Paid</td></tr><tr class="border-b"><td class="p-2">INV002</td><td class="p-2">Pending</td></tr></tbody></table></div>',
    name: "shadcn table",
    why: "TableHead renders th",
  },
  {
    expect: { "#a": "none" },
    html: '<table id="a" class="rdp-month_grid" role="grid"><thead aria-hidden="true"><tr class="rdp-weekdays"><th class="rdp-weekday" scope="col">Mo</th><th class="rdp-weekday" scope="col">Tu</th></tr></thead><tbody><tr class="rdp-week"><td class="rdp-day" role="gridcell">1</td><td class="rdp-day" role="gridcell">2</td></tr><tr class="rdp-week"><td class="rdp-day" role="gridcell">8</td><td class="rdp-day" role="gridcell">9</td></tr></tbody></table>',
    name: "react day picker month grid",
    why: "weekday headers are th",
  },
  {
    expect: { "#a": "review" },
    html: '<table id="a" class="MuiTable-root"><tbody class="MuiTableBody-root"><tr class="MuiTableRow-root"><td class="MuiTableCell-root">Frozen yoghurt</td><td class="MuiTableCell-root">159</td></tr><tr class="MuiTableRow-root"><td class="MuiTableCell-root">Eclair</td><td class="MuiTableCell-root">262</td></tr></tbody></table>',
    name: "mui table body without a head",
    why: "the values have nothing that says what they are",
  },
];

const ERROR_SUGGESTION: readonly EdgeCase[] = [
  {
    expect: { "#a": "none" },
    html: '<div class="space-y-2"><label class="text-sm font-medium text-destructive" for="a">Email</label><input type="email" id="a" class="flex h-9 w-full" aria-describedby=":r1:-form-item-description :r1:-form-item-message" aria-invalid="true"><p id=":r1:-form-item-description" class="text-sm text-muted-foreground">We never share it.</p><p id=":r1:-form-item-message" class="text-sm font-medium text-destructive">Invalid email</p></div>',
    name: "shadcn form with a description",
    why: "the description and the field type say what is expected",
  },
  {
    expect: { "#a": "review" },
    html: '<div class="MuiFormControl-root"><label for="a">Website</label><input id="a" type="url" aria-invalid="true" aria-describedby="a-helper"><p id="a-helper" class="MuiFormHelperText-root Mui-error">Invalid value</p></div>',
    name: "mui helper text with a generic error",
    why: "3.3.3: the expected format is known, the message gives no suggestion",
  },
  {
    expect: { "#a": "none" },
    html: '<div class="MuiFormControl-root"><label for="a">Website</label><input id="a" type="url" aria-invalid="true" aria-describedby="a-helper"><p id="a-helper" class="MuiFormHelperText-root Mui-error">Start with https://</p></div>',
    name: "mui helper text with a suggestion",
    why: "the message says what to enter",
  },
];

describe("review rules for criteria without a rule", () => {
  edgeSuite("gaps", {
    "descriptive-labels": DESCRIPTIVE_LABELS,
    "error-suggestion": ERROR_SUGGESTION,
    "media-alternative": MEDIA_ALTERNATIVE,
    "sensory-instructions": SENSORY_INSTRUCTIONS,
    "table-headers": TABLE_HEADERS,
  });
});
