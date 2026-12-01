import { it } from "vitest";

import { target } from "../src/rules/target";
import { audit } from "./helpers";

it("footer probe", async () => {
  document.body.innerHTML = `<ul style="list-style:none;padding:0;margin:40px 8px;font:12px/14px sans-serif"><li><a id="a" href="#1">about</a></li><li><a id="b" href="#2">careers</a></li></ul>`;
  const engine = await audit("aa", [target]);
  const rects = ["#a", "#b"].map((s) => {
    const r = document.querySelector(s)!.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100);
  });
  const out = `PROBE footer ${getComputedStyle(document.querySelector("#a")!).fontFamily} ${JSON.stringify(rects)} ${JSON.stringify([...engine.issues.values()].map((i) => [i.el.id, i.tier, i.reason, i.data]))}`;
  engine.stop();
  throw new Error(out);
});
