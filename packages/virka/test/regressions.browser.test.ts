import { afterEach, describe, expect, it } from "vitest";

import { imageAlt } from "../src/rules/image-alt";
import { langValid } from "../src/rules/lang-valid";
import { list } from "../src/rules/list";
import { name } from "../src/rules/name";
import { nested } from "../src/rules/nested";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FIXTURE = `
  <section>
    <a href="#post" data-expect="nested:review">post <div aria-hidden="true"><button>bookmark</button></div></a>
    <div style="position: relative">
      <button>upload</button>
      <input type="file" data-expect="name:review" style="position: absolute; inset: 0; opacity: 0" />
    </div>
    <input type="image" src="go.png" value="go" data-expect="image-alt:review" />
    <span lang="i-klingon">qapla</span>
    <menu data-expect="list:review"><button>bold</button></menu>
    <div aria-labelledby=":r0:" role="button" tabindex="0" data-expect="name:certain"></div>
  </section>
`;

describe("review findings", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("keeps doubtful cases out of the certain tier", async () => {
    document.body.innerHTML = FIXTURE;
    engine = await audit("aa", [name, imageAlt, nested, list, langValid]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
