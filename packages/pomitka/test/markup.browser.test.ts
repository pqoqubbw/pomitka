import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";

const live: Instance[] = [];

describe("report markup", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("keeps attribute names but drops values that can carry private data", async () => {
    document.body.innerHTML = `<a id="go" class="nav" href="/reset?token=s3cret" data-csrf="abc" aria-describedby="hint" data-email="ann@example.com"><img src="/x.png?sig=1" alt=""></a><img id="pic" src="/me.png" alt="photo of ann" role="bananas" aria-hidden="false" aria-label="ann">`;

    const instance = createPomitka({ rules: [name, role] });

    live.push(instance);
    await instance.settled();

    const markup = instance.json().map((issue) => issue.markup);

    expect(markup.toSorted()).toStrictEqual([
      '<a id="go" class="nav" href data-csrf aria-describedby="hint" data-email>',
      '<img id="pic" src alt="…" role="bananas" aria-hidden="false" aria-label>',
    ]);
  });
});
