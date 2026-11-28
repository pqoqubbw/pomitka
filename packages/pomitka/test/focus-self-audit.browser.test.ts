import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { attachOverlay, createPomitka } from "../src";
import type { Instance } from "../src";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { videoInline } from "../src/rules/video-inline";
import { SEL } from "./ui-kit";

type Theme = "light" | "dark";

const PAGE =
  '<main><button id="fix"></button><div id="check" role="text">hi</div><video id="clip" autoplay muted width="160" height="90"></video></main>';

const cleanups: (() => void)[] = [];

const wait = async (ms: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const nextFrame = async (): Promise<void> => {
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
};

const hostsOf = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>("*")].filter(
    (host) => host.localName.startsWith("pomitka-") && host.shadowRoot !== null
  );

const running = (): Animation[] =>
  [document, ...hostsOf().flatMap((host) => host.shadowRoot ?? [])]
    .flatMap((root) => root.getAnimations())
    .filter(
      (animation) =>
        animation.playState === "running" &&
        Number.isFinite(
          animation.effect?.getComputedTiming().endTime ?? Number.NaN
        )
    );

const motion = async (): Promise<void> => {
  await nextFrame();

  for (let moving = running(); moving.length > 0; moving = running()) {
    await Promise.allSettled(
      moving.map(async (animation) => await animation.finished)
    );

    await nextFrame();
  }

  await nextFrame();
  await nextFrame();
};

const settle = async (instance: Instance): Promise<void> => {
  await wait(60);
  await instance.settled();
  await motion();
};

const query = (selector: string): HTMLElement => {
  for (const host of hostsOf()) {
    const found = host.shadowRoot?.querySelector<HTMLElement>(selector);

    if (found) {
      return found;
    }
  }

  throw new Error(`missing ${selector}`);
};

const click = async (selector: string): Promise<void> => {
  await userEvent.click(query(selector));
  await motion();
};

const selfFindings = async (): Promise<string[]> => {
  const found: string[] = [];

  for (const host of hostsOf()) {
    const audit = createPomitka({
      id: `self-${found.length}`,
      isOwn: () => false,
      root: host,
    });

    await audit.settled();
    await wait(300);
    await audit.settled();

    for (const issue of audit.issues()) {
      if (issue.tier !== "improve" || issue.rule === "sticky-hover") {
        const key = issue.el instanceof HTMLElement ? issue.el.dataset.key : "";

        found.push(
          `${issue.rule} ${issue.tier} ${key ?? issue.el.localName} ${issue.el.textContent.slice(0, 20)} ${issue.reason ?? ""} ${JSON.stringify(issue.data ?? {})}`
        );
      }
    }

    audit.destroy();
  }

  return found;
};

const mount = async (theme: Theme, markup = PAGE): Promise<void> => {
  localStorage.setItem("pomitka:theme", theme);
  document.body.innerHTML = markup;

  const instance = createPomitka({ rules: [name, role, videoInline] });
  const detach = attachOverlay(instance);

  cleanups.push(() => {
    detach();
    instance.destroy();
  });

  await settle(instance);
};

const STEPS: readonly (readonly [string, readonly string[]])[] = [
  ["bar", []],
  ["list", [SEL.badge]],
  ["home", ['[data-act="home"]']],
  ["improve", ['[data-bucket="improve"]']],
  ["card", [".rows .place"]],
  ["hover ignore", []],
  ["settings", ["{Escape}", SEL.settingsOpener]],
  ["checks", ['[data-page="wcag"]']],
];

const walk = async (
  look: () => Promise<string[]> | string[]
): Promise<Record<string, string[]>> => {
  const seen: Record<string, string[]> = {};

  for (const [step, clicks] of STEPS) {
    for (const selector of clicks) {
      if (selector.startsWith("{")) {
        await userEvent.keyboard(selector);
        await motion();
      } else {
        await click(selector);
      }
    }

    if (step === "hover ignore") {
      await userEvent.hover(query('[data-act="answer"]'));
      await motion();
    }

    seen[step] = await look();
  }

  return seen;
};

const clean = Object.fromEntries(STEPS.map(([step]) => [step, []]));

describe("pomitka's own UI", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    localStorage.removeItem("pomitka:theme");
    document.body.replaceChildren();
  });

  it.each(["light", "dark"] as const)(
    "gives no findings when pomitka audits its own UI in the %s theme",
    async (theme) => {
      await mount(theme);

      await expect(walk(selfFindings)).resolves.toStrictEqual(clean);
    }
  );
});
