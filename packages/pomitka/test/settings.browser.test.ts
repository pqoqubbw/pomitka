import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { createPomitka } from "../src";
import { IMPROVE_GROUPS } from "../src/ui/groups";
import type { Theme } from "../src/ui/tokens";
import { mountSettings, need, panelOf, settled, tap } from "./settings-kit";
import type { Mounted, Options } from "./settings-kit";
import { SEL, find, frames, mount, until } from "./ui-kit";

const cleanups: (() => void)[] = [];

const open = async (options: Options = {}): Promise<Mounted> => {
  const mounted = await mountSettings(options);

  cleanups.push(mounted.destroy);
  mounted.ctx.setOpen("settings");
  await frames();

  return mounted;
};

const label = (shadow: ShadowRoot, key: string): string | null =>
  need(shadow, key).getAttribute("aria-label");

const words = (shadow: ShadowRoot): string[] =>
  [...shadow.querySelectorAll(".s-chip .s-word")].map(
    (node) => node.textContent
  );

const selfFindings = async (host: HTMLElement): Promise<string[]> => {
  const audit = createPomitka({ id: "self", isOwn: () => false, root: host });

  await audit.settled();

  await new Promise((resolve) => {
    setTimeout(resolve, 300);
  });

  await audit.settled();

  const found = audit
    .issues()
    .filter((issue) => issue.tier !== "improve")
    .map(
      (issue) =>
        `${issue.rule} ${issue.tier} ${issue.el instanceof HTMLElement ? (issue.el.dataset.key ?? issue.el.className) : issue.el.localName}`
    );

  audit.destroy();

  return found;
};

describe("settings", () => {
  afterEach(() => {
    for (const done of cleanups.splice(0)) {
      done();
    }

    vi.restoreAllMocks();
    localStorage.removeItem("pomitka:corner");
    document.body.innerHTML = "";
  });

  it("shows the level, the checkbox and the on counts of each family", async () => {
    const { shadow } = await open({ off: ["aria", "page", ...IMPROVE_GROUPS] });

    expect([
      panelOf(shadow)?.getAttribute("aria-label"),
      label(shadow, "settings:theme"),
      label(shadow, "settings:level"),
      need(shadow, "settings:rings").getAttribute("aria-checked"),
      label(shadow, "settings:wcag"),
      label(shadow, "settings:improve"),
      [...shadow.querySelectorAll(".k-count")].map((node) => node.textContent),
    ]).toStrictEqual([
      "Pomitka settings",
      "Switch to dark theme",
      "WCAG level, AA",
      "true",
      "WCAG checks, 5 of 7 on",
      "Improve checks, none on",
      ["5 of 7", "None"],
    ]);
  });

  it("toggles rings, groups and theme from their rows and keeps the counts in step", async () => {
    const { ctx, shadow } = await open();

    await tap(shadow, "settings:rings");
    await tap(shadow, "settings:wcag");
    await tap(shadow, "settings:group-focus");

    expect([
      ctx.view().rings,
      [...ctx.view().off],
      need(shadow, "settings:group-focus").getAttribute("aria-checked"),
      need(shadow, "settings:group-focus").textContent,
      need(shadow, "settings:group-focus").querySelector<HTMLElement>(".k-tile")
        ?.dataset.hollow,
    ]).toStrictEqual([false, ["focus"], "false", "FocusOff", ""]);

    await tap(shadow, "settings:back");
    await tap(shadow, "settings:theme");

    expect([
      need(shadow, "settings:rings").getAttribute("aria-checked"),
      shadow.querySelector(".k-count")?.textContent,
      ctx.view().theme,
      label(shadow, "settings:theme"),
    ]).toStrictEqual(["false", "6 of 7", "dark", "Switch to light theme"]);
  });

  it("rolls the level by mouse, survives a second click mid-roll and settles to one word", async () => {
    const { instance, shadow } = await open();
    const chip = need(shadow, "settings:level").querySelector<HTMLElement>(
      ".s-chip"
    );
    const before = chip?.offsetWidth;

    await userEvent.click(need(shadow, "settings:level"));
    await frames(2);

    const rolling = words(shadow);

    await userEvent.click(need(shadow, "settings:level"));
    await frames(2);
    await settled(shadow);

    expect([
      rolling,
      instance.level(),
      words(shadow),
      chip?.isConnected,
      chip?.offsetWidth,
      label(shadow, "settings:level"),
      shadow.querySelector('[role="status"]')?.textContent,
    ]).toStrictEqual([
      ["AAA", "AA"],
      "aa",
      ["AA"],
      true,
      before,
      "WCAG level, AA",
      "WCAG level AA",
    ]);
  });

  it("leaves a level set in code alone and says where it is set", async () => {
    const { instance, shadow } = await open({ level: "aaa", locked: true });

    await userEvent.click(need(shadow, "settings:level"), { force: true });
    await frames();

    expect([
      instance.level(),
      words(shadow),
      need(shadow, "settings:level").getAttribute("aria-disabled"),
      label(shadow, "settings:level"),
      shadow.querySelector(".s-chip .k-tip")?.textContent,
    ]).toStrictEqual([
      "aaa",
      ["AAA"],
      "true",
      "WCAG level, AAA, set in code",
      "Set in codelevel: 'aaa'",
    ]);
  });

  it("copies each command for the current page and level and marks only that row", async () => {
    const write = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    const { shadow } = await open({ level: "aaa" });

    await tap(shadow, "settings:agents");
    await tap(shadow, "settings:cli-check");
    await tap(shadow, "settings:cli-init");

    expect([
      write.mock.calls.map(([text]) => text),
      [...shadow.querySelectorAll<HTMLElement>(".s-cmd .k-copy")].map((node) =>
        Object.hasOwn(node.dataset, "copied")
      ),
    ]).toStrictEqual([
      [
        `npx pomitka check '${location.href.replaceAll("'", String.raw`'\''`)}' --level aaa`,
        "npx pomitka init",
      ],
      [true, true, false],
    ]);
  });

  it("hides pomitka from its row", async () => {
    const { hidden, shadow } = await open();

    await tap(shadow, "settings:hide");

    expect(hidden()).toBe(1);
  });

  it("clips the page switch while the height moves and ends on the layout height", async () => {
    const { shadow } = await open();
    const panel = panelOf(shadow);

    await tap(shadow, "settings:improve");

    const motion = panel
      ?.getAnimations()
      .find((item) =>
        item.effect instanceof KeyframeEffect
          ? item.effect.getKeyframes().some((frame) => "height" in frame)
          : false
      );
    const during = panel ? getComputedStyle(panel).overflow : "";
    const last =
      motion?.effect instanceof KeyframeEffect
        ? motion.effect.getKeyframes().at(-1)?.height
        : undefined;

    await settled(shadow);

    expect([
      motion?.playState !== undefined,
      during,
      panel ? getComputedStyle(panel).overflow : "",
      last,
    ]).toStrictEqual([
      true,
      "clip",
      "visible",
      panel ? getComputedStyle(panel).height : "",
    ]);
  });

  it("opens the header tips below when the badge sits in a top corner", async () => {
    localStorage.setItem("pomitka:corner", "top-right");

    const mounted = await mount("<p>fine</p>");

    cleanups.push(mounted.detach);

    const { shadow } = mounted;
    const badge = find(shadow, SEL.badge);

    await userEvent.click(badge);
    await until(() => shadow.querySelector(SEL.settings) !== null);
    await settled(shadow);

    const tip = find(shadow, ".s-theme>.k-tip").getBoundingClientRect();
    const theme = find(shadow, ".s-theme").getBoundingClientRect();
    const mark = badge.getBoundingClientRect();

    expect([
      tip.top >= theme.bottom,
      tip.right <= mark.left ||
        tip.left >= mark.right ||
        tip.bottom <= mark.top ||
        tip.top >= mark.bottom,
    ]).toStrictEqual([true, true]);
  });

  it.each<[Theme, Options, readonly string[]]>([
    ["light", {}, []],
    ["dark", { level: "aaa", locked: true }, []],
    ["light", { off: ["aria"] }, ["settings:wcag"]],
    ["dark", {}, ["settings:agents"]],
  ])("passes its own rules in %s", async (theme, options, pages) => {
    const { host, shadow } = await open({ ...options, theme });

    for (const page of pages) {
      await tap(shadow, page);
    }

    await settled(shadow);

    await expect(selfFindings(host)).resolves.toStrictEqual([]);
  });
});
