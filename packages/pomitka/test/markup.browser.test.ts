import { afterEach, describe, expect, it } from "vitest";

import { createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";

const live: Instance[] = [];

describe("report markup", () => {
  afterEach(() => {
    for (const instance of live.splice(0)) {
      instance.destroy();
    }

    document.body.replaceChildren();
  });

  it("keeps attribute names but drops values that can carry private data", async () => {
    document.body.innerHTML = `<a id="go" class="nav" href="/reset?token=s3cret" data-csrf="abc" aria-describedby="hint" data-email="ann@example.com"><img src="/x.png?sig=1" alt=""></a>`;

    const instance = createPomitka({ rules: [name] });

    live.push(instance);
    await instance.settled();

    const [issue] = instance.json();

    expect(issue?.markup).toBe(
      '<a id="go" class="nav" href data-csrf aria-describedby data-email>'
    );
  });
});
