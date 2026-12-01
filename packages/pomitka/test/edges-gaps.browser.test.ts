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

describe("review rules for criteria without a rule", () => {
  edgeSuite("gaps", {
    "media-alternative": MEDIA_ALTERNATIVE,
    "table-headers": TABLE_HEADERS,
  });
});
