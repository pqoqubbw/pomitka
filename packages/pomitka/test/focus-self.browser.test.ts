import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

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

const PROBE = (() => {
  const canvas = document.createElement("canvas");

  canvas.width = 1;
  canvas.height = 1;

  return canvas.getContext("2d", { willReadFrequently: true });
})();

const rgba = (color: string): number[] => {
  if (PROBE === null) {
    return [0, 0, 0, 0];
  }

  PROBE.clearRect(0, 0, 1, 1);
  PROBE.fillStyle = "#000";
  PROBE.fillStyle = color;
  PROBE.fillRect(0, 0, 1, 1);

  const [red = 0, green = 0, blue = 0, alpha = 0] = PROBE.getImageData(
    0,
    0,
    1,
    1
  ).data;

  return [red, green, blue, alpha / 255];
};

const over = (top: number[], bottom: number[]): number[] => {
  const alpha = top[3] ?? 1;

  return [
    ...[0, 1, 2].map(
      (index) => (top[index] ?? 0) * alpha + (bottom[index] ?? 0) * (1 - alpha)
    ),
    1,
  ];
};

const luminance = (color: number[]): number => {
  const [red = 0, green = 0, blue = 0] = color.map((value) => {
    const channel = value / 255;

    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const ratioOf = (a: number[], b: number[]): number => {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);

  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};

const parentOf = (node: Node): Node | null =>
  node.parentNode instanceof ShadowRoot
    ? node.parentNode.host
    : node.parentNode;

const backdropOf = (el: Element): number[] => {
  const stack: number[][] = [];

  for (let node: Node | null = el; node !== null; node = parentOf(node)) {
    if (node instanceof Element) {
      const color = rgba(getComputedStyle(node).backgroundColor);

      if ((color[3] ?? 0) > 0) {
        stack.push(color);
      }

      if ((color[3] ?? 0) >= 1) {
        break;
      }
    }
  }

  let backdrop = [255, 255, 255, 1];

  for (const color of stack.toReversed()) {
    backdrop = over(color, backdrop);
  }

  return backdrop;
};

const opaque = (el: Element): boolean => {
  let opacity = 1;

  for (
    let node: Element | null = el;
    node !== null;
    node = node.parentElement
  ) {
    opacity *= Number(getComputedStyle(node).opacity);
  }

  return opacity > 0.99;
};

const faintTexts = (): string[] => {
  const faint: string[] = [];

  for (const host of hostsOf()) {
    for (const el of host.shadowRoot?.querySelectorAll<HTMLElement>("*") ??
      []) {
      const own = [...el.childNodes].some(
        (node) =>
          node.nodeType === Node.TEXT_NODE &&
          (node.textContent ?? "").trim() !== ""
      );
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);

      if (
        own &&
        box.width > 0 &&
        box.height > 0 &&
        style.visibility !== "hidden" &&
        opaque(el)
      ) {
        const backdrop = backdropOf(el);
        const ratio = ratioOf(over(rgba(style.color), backdrop), backdrop);

        if (ratio < 4.5) {
          faint.push(`${el.textContent.trim()} ${ratio.toFixed(2)}`);
        }
      }
    }
  }

  return faint;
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
    "keeps every text at 4.5:1 in the %s theme",
    async (theme) => {
      await mount(theme);

      await expect(walk(faintTexts)).resolves.toStrictEqual(clean);
    }
  );

  it("closes the list when a card opens under it on a phone", async () => {
    await page.viewport(390, 700);

    await mount(
      "light",
      '<main><div style="height:560px"></div><button id="fix"></button><div style="height:900px"></div></main>'
    );

    const focusedKey = (): string => {
      for (const host of hostsOf()) {
        const active = host.shadowRoot?.activeElement;

        if (active instanceof HTMLElement) {
          return active.dataset.key ?? "";
        }
      }

      return "";
    };

    query('[data-key="bar:list"]').focus();
    await userEvent.keyboard("{Enter}");
    await motion();
    query('[data-act="place"]').focus();
    await userEvent.keyboard("{Enter}");
    await motion();

    const card = query(SEL.card).getBoundingClientRect();
    const open = hostsOf().some(
      (host) =>
        host.shadowRoot?.querySelector(`${SEL.list}:not(.leaving)`) !== null
    );

    await userEvent.keyboard("{Escape}");
    await motion();

    expect([open, card.height > 0, focusedKey()]).toStrictEqual([
      false,
      true,
      "bar:list",
    ]);

    await page.viewport(414, 896);
  });
});
