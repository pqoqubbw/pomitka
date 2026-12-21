import { afterEach, describe, expect, it, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import { name } from "../src/rules/name";
import { SEL, find, frames, mount as mountUi, until } from "./ui-kit";
import type { Mounted } from "./ui-kit";

type Step =
  | readonly ["move", number, number, number?]
  | readonly ["down" | "up"]
  | readonly ["press", string]
  | readonly ["wait", number];

const pointer = async (steps: readonly Step[]): Promise<void> => {
  await (
    commands as unknown as {
      pointer: (steps: readonly Step[]) => Promise<void>;
    }
  ).pointer(steps);
};

const cleanups: (() => void)[] = [];

const mount = async (markup: string): Promise<Mounted> => {
  const mounted = await mountUi(markup, [name]);

  cleanups.push(mounted.detach);

  return mounted;
};

const parts = (shadow: ShadowRoot) => ({
  badge: find(shadow, SEL.badge),
  box: find(shadow, ".b-badge"),
  logo: find(shadow, SEL.logo),
  root: find(shadow, '[data-slice="badge"]'),
  ui: find(shadow, SEL.ui),
});

const center = (node: Element): readonly [number, number] => {
  const box = node.getBoundingClientRect();

  return [box.left + box.width / 2, box.top + box.height / 2];
};

const controlled = (shadow: ShadowRoot, badge: Element): string | null => {
  const id = badge.getAttribute("aria-controls");

  return id === null
    ? null
    : (shadow.querySelector<HTMLElement>(`#${id}`)?.dataset.slice ?? "");
};

const EVENT_GAP_MS = 8;

const steadyClock = (): void => {
  const times = new WeakMap<Event, number>();
  let now = 0;

  const clock = vi
    .spyOn(Event.prototype, "timeStamp", "get")
    .mockImplementation(function timeStamp(this: Event) {
      const known = times.get(this);

      if (known !== undefined) {
        return known;
      }

      now += EVENT_GAP_MS;
      times.set(this, now);

      return now;
    });

  cleanups.push(() => {
    clock.mockRestore();
  });
};

const press = (node: Element): Step[] => [["move", ...center(node)], ["down"]];

describe("corner badge", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    localStorage.removeItem("pomitka:corner");
  });

  it("shows the worst tier count and toggles the list on click", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge } = parts(shadow);

    await until(() => shadow.querySelector(".b-anchor[hidden]") === null);
    expect(find(shadow, ".b-pill").dataset.tier).toBe("certain");
    expect(find(shadow, ".b-pill").textContent).toBe("1");

    expect(badge.getAttribute("aria-label")).toBe("pomitka, 1 to fix");

    await userEvent.click(badge);
    await frames(2);
    expect(badge.getAttribute("aria-expanded")).toBe("true");

    await userEvent.click(badge);
    await frames(2);
    expect(badge.getAttribute("aria-expanded")).toBe("false");
  });

  it("points aria-controls at the open panel only", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge } = parts(shadow);

    expect(controlled(shadow, badge)).toBeNull();

    await userEvent.click(badge);
    await frames(2);
    expect(controlled(shadow, badge)).toBe("list");

    await userEvent.click(badge);
    await frames(2);
    expect(controlled(shadow, badge)).toBeNull();
  });

  it("keeps a 999+ pill inside the viewport in a left corner", async () => {
    localStorage.setItem("pomitka:corner", "top-left");
    const { shadow } = await mount("<button></button>".repeat(1000));

    await until(() => find(shadow, ".b-pill").textContent === "999+");

    await until(
      () =>
        find(shadow, ".b-pill").getAnimations({ subtree: true }).length === 0
    );

    expect(
      find(shadow, ".b-pill").getBoundingClientRect().left
    ).toBeGreaterThan(-0.05);
  });

  it("has no pill on a clean page and opens settings from the mark", async () => {
    const { shadow } = await mount("<p>fine</p>");
    const { logo } = parts(shadow);

    expect(find(shadow, ".b-anchor").hidden).toBe(true);

    expect(logo.getAttribute("aria-label")).toBe(
      "pomitka, nothing to fix, settings"
    );

    await userEvent.click(logo);
    await frames(2);
    expect(logo.getAttribute("aria-expanded")).toBe("true");
    expect(controlled(shadow, logo)).toBe("settings");
  });

  it("opens settings from the mark while the pill opens the list", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge, logo } = parts(shadow);

    await until(() => shadow.querySelector(".b-anchor[hidden]") === null);
    expect(logo.getAttribute("aria-label")).toBe("pomitka settings");

    await userEvent.click(logo);
    await frames(2);
    expect(controlled(shadow, logo)).toBe("settings");
    expect(badge.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(badge);
    await frames(2);
    expect(controlled(shadow, badge)).toBe("list");
    expect(logo.getAttribute("aria-expanded")).toBe("false");
  });

  it("moves to the neighboring corner with arrow keys", async () => {
    const { shadow } = await mount("<p>fine</p>");
    const { logo, ui } = parts(shadow);

    logo.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(ui.dataset.corner).toBe("top-right");
    await userEvent.keyboard("{ArrowLeft}");
    expect(ui.dataset.corner).toBe("top-left");
    expect(localStorage.getItem("pomitka:corner")).toBe("top-left");
    await until(() => shadow.querySelector(".sh-live")?.textContent !== "");
    expect(find(shadow, ".sh-live").textContent).toBe("Moved to the top left");
  });

  it("drags to the aimed corner, keeps it and swallows the click", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge, box, root, ui } = parts(shadow);

    await pointer([...press(badge), ["move", 60, 60, 12], ["wait", 160]]);

    await frames(1);
    expect(root.dataset.lifted).toBe("");
    expect(ui.dataset.corner).toBe("bottom-right");

    await pointer([["up"]]);

    expect([ui.dataset.corner, root.dataset.lifted]).toStrictEqual([
      "top-left",
      undefined,
    ]);

    await frames(2);
    await until(() => box.getAnimations().length === 0, 40);

    expect([
      badge.getAttribute("aria-expanded"),
      box.getBoundingClientRect().left,
      box.getBoundingClientRect().top,
    ]).toStrictEqual(["false", 16, 16]);
  });

  it("treats a move under the threshold as a click", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge, ui } = parts(shadow);
    const [x, y] = center(badge);

    await pointer([...press(badge), ["move", x - 3, y - 2, 2], ["up"]]);
    await frames(2);
    expect(ui.dataset.corner).toBe("bottom-right");
    expect(badge.getAttribute("aria-expanded")).toBe("true");
  });

  it("returns home on Escape", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge, root, ui } = parts(shadow);

    await pointer([
      ...press(badge),
      ["move", 60, 60, 8],
      ["wait", 160],
      ["press", "Escape"],
    ]);

    expect(root.dataset.lifted).toBeUndefined();
    await pointer([["up"]]);
    await frames(2);
    expect(ui.dataset.corner).toBe("bottom-right");
    expect(localStorage.getItem("pomitka:corner")).toBeNull();
    expect(badge.getAttribute("aria-expanded")).toBe("false");
  });

  it("lands where a fling points, not where it was let go", async () => {
    const { shadow } = await mount("<button></button>");
    const { badge, ui } = parts(shadow);
    const [x, y] = center(badge);

    steadyClock();

    await pointer([
      ...press(badge),
      ["move", innerWidth * 0.75, y, 2],
      ["move", innerWidth * 0.6, y, 2],
      ["up"],
    ]);

    expect(x).toBeGreaterThan(innerWidth / 2);
    expect(ui.dataset.corner).toBe("bottom-left");
  });

  it.each(["light", "dark"] as const)(
    "passes pomitka's own audit in the %s theme",
    async (theme) => {
      localStorage.setItem("pomitka:theme", theme);
      await mount("<button></button>");
      localStorage.removeItem("pomitka:theme");

      const host = document.querySelector("pomitka-root");
      const audit = createPomitka({
        id: "self",
        isOwn: () => false,
        root: host ?? document.body,
      });

      await audit.settled();
      cleanups.push(audit.destroy);

      expect(
        audit
          .issues()
          .filter((issue) => issue.tier !== "improve")
          .map((issue) => `${issue.rule} ${issue.el.localName}`)
      ).toStrictEqual([]);
    }
  );
});
