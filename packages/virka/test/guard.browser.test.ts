import { afterEach, describe, expect, it } from "vitest";

import { guard } from "../src/report/guard";
import type { Probe } from "../src/report/guard";

const FIXTURE = `
  <main>
    <p id="plain">plain text</p>
    <p id="aria" aria-hidden="true">aria</p>
    <div aria-hidden="true"><p id="inside">inside</p></div>
    <div inert><button id="inert">inert</button></div>
    <p id="none" style="display: none">none</p>
    <p id="clear" style="opacity: 0">clear</p>
    <p id="ghost" style="visibility: hidden">ghost</p>
    <p id="tiny" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">tiny</p>
    <p id="away" style="position: absolute; left: -9999px">away</p>
    <button id="untab" tabindex="-1">untab</button>
    <button id="flat" role="presentation">flat</button>
    <button id="focus" aria-hidden="true">focus</button>
    <span id="swap">swap</span>
  </main>
`;

const probeOf = (id: string, markup: string, rule = "contrast"): Probe => ({
  id,
  markup,
  rule,
  selector: `#${id}`,
});

const howOf = (probe: Probe): string | undefined => guard([probe])[0]?.how;

describe(guard, () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("names every way an element was hidden", () => {
    document.body.innerHTML = FIXTURE;

    const cases: Record<string, string | undefined> = {
      aria: 'aria-hidden="true"',
      away: "a position off the page",
      clear: "display, visibility or opacity",
      flat: 'role="presentation"',
      ghost: "display, visibility or opacity",
      inert: "inert",
      inside: 'aria-hidden="true"',
      none: "display, visibility or opacity",
      plain: undefined,
      tiny: "a size of 1px or less",
      untab: 'tabindex="-1"',
    };
    const tags: Record<string, string> = {
      flat: "button",
      inert: "button",
      untab: "button",
    };
    const found = Object.fromEntries(
      Object.keys(cases).map((id) => {
        const tag = tags[id] ?? "p";

        return [id, howOf(probeOf(id, `<${tag}>${id}</${tag}>`))];
      })
    );

    expect(found).toStrictEqual(cases);
  });

  it("keeps attributes the element already had", () => {
    document.body.innerHTML = FIXTURE;

    expect(
      howOf(probeOf("untab", '<button id="untab" tabindex="-1">untab</button>'))
    ).toBeUndefined();

    expect(
      howOf(
        probeOf("flat", '<button id="flat" role="presentation">flat</button>')
      )
    ).toBeUndefined();

    expect(howOf(probeOf("untab", '<button class="a">untab…'))).toBeUndefined();
  });

  it("tells removal apart from hiding", () => {
    document.body.innerHTML = FIXTURE;

    expect(howOf(probeOf("gone", "<p>gone</p>"))).toBe("removed");
    expect(howOf(probeOf("swap", "<p>swap</p>"))).toBe("removed");

    expect(howOf({ ...probeOf("x", "<p>x</p>"), selector: "p[" })).toBe(
      "removed"
    );
  });

  it("leaves rules whose fix is about hiding alone", () => {
    document.body.innerHTML = FIXTURE;

    expect(
      howOf(probeOf("focus", "<button>focus</button>", "hidden-focus"))
    ).toBeUndefined();
  });
});
