import { afterEach, describe, expect, it } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { attachOverlay, createPomitka } from "../src";
import type { Instance } from "../src";
import { nextFrame, wait } from "../src/live/keyboard";
import { name } from "../src/rules/name";
import { role } from "../src/rules/role";
import { videoInline } from "../src/rules/video-inline";
import { MINOR_WAIT_MS } from "../src/watch/engine";
import { SEL } from "./ui-kit";

type Theme = "light" | "dark";

const PAGE =
  '<main><button id="fix"></button><div id="check" role="text">hi</div><video id="clip" autoplay muted width="160" height="90"></video></main>';

const cleanups: (() => void)[] = [];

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
  await nextFrame();
  await nextFrame();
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
        style.clipPath === "none" &&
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

const selfFindings = async (): Promise<string[]> => {
  const audits = hostsOf().map((host, index) =>
    createPomitka({ id: `self-${index}`, isOwn: () => false, root: host })
  );

  await Promise.all(audits.map(async (audit) => await audit.settled()));
  await wait(MINOR_WAIT_MS);
  await Promise.all(audits.map(async (audit) => await audit.settled()));

  const found = audits.flatMap((audit) =>
    audit
      .issues()
      .filter(
        (issue) => issue.tier !== "improve" || issue.rule === "sticky-hover"
      )
      .map((issue) => {
        const key = issue.el instanceof HTMLElement ? issue.el.dataset.key : "";

        return `${issue.rule} ${issue.tier} ${key ?? issue.el.localName} ${issue.el.textContent.slice(0, 20)} ${issue.reason ?? ""} ${JSON.stringify(issue.data ?? {})}`;
      })
  );

  for (const audit of audits) {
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
  ["badge", []],
  ["list", [SEL.badge]],
  ["improve", ['[data-act="list:tab"][data-tier="improve"]']],
  ["card", ['[data-act="list:row"]']],
  ["hover ignore", ["{hover}"]],
  ["ignored", ['[data-act="card:ignore"]']],
  ["settings", ["{Escape}", "{Escape}", "{menu}"]],
  ["checks", ['[data-act="settings:page"][data-page="wcag"]']],
  [
    "agents",
    [
      '[data-act="settings:back"]',
      '[data-act="settings:page"][data-page="agents"]',
    ],
  ],
];

const act = async (step: string): Promise<void> => {
  if (step === "{hover}") {
    await userEvent.hover(query('[data-act="card:ignore"]'));
  } else if (step === "{menu}") {
    await userEvent.click(query(SEL.badge), { button: "right" });
  } else if (step.startsWith("{")) {
    await userEvent.keyboard(step);
  } else {
    await userEvent.click(query(step));
  }

  await motion();
};

const look = async (): Promise<string[]> => [
  ...faintTexts().map((text) => `faint ${text}`),
  ...(await selfFindings()),
];

const walk = async (
  see: () => Promise<string[]> = look
): Promise<Record<string, string[]>> => {
  const seen: Record<string, string[]> = {};

  for (const [step, actions] of STEPS) {
    for (const action of actions) {
      await act(action);
    }

    seen[step] = await see();
  }

  return seen;
};

const surfaces = (): HTMLElement[] =>
  hostsOf().flatMap((host) =>
    [
      ...(host.shadowRoot?.querySelectorAll<HTMLElement>(
        ".k-surface, .b-badge"
      ) ?? []),
    ].filter((el) => el.getBoundingClientRect().width > 0)
  );

const unframed = (): string[] => [
  ...faintTexts().map((text) => `faint ${text}`),
  ...surfaces()
    .filter((el) => getComputedStyle(el).outlineStyle === "none")
    .map((el) => `no outline ${el.className}`),
];

const focused = (): { key: string; outline: string } => {
  const el = hostsOf()
    .map((host) => host.shadowRoot?.activeElement)
    .find((node) => node instanceof HTMLElement);

  if (!(el instanceof HTMLElement)) {
    return { key: "", outline: "" };
  }

  const style = getComputedStyle(el);

  return {
    key: el.dataset.key ?? el.localName,
    outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`,
  };
};

const press = async (key: string): Promise<void> => {
  await userEvent.keyboard(key);
  await motion();
};

const media = async (forcedColors: "active" | "none"): Promise<void> => {
  await (
    commands as unknown as {
      media: (options: { forcedColors: "active" | "none" }) => Promise<void>;
    }
  ).media({ forcedColors });
};

const escapes = (): string[] =>
  surfaces()
    .map((el) => [el.className, el.getBoundingClientRect()] as const)
    .filter(
      ([, box]) =>
        box.left < 0 ||
        box.top < 0 ||
        box.right > innerWidth ||
        box.bottom > innerHeight
    )
    .map(
      ([label, box]) =>
        `${label} ${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.right)},${Math.round(box.bottom)}`
    );

const clean = Object.fromEntries(STEPS.map(([step]) => [step, []]));

const EMULATES_FORCED_COLORS = server.browser === "chromium";

describe("pomitka's own UI", () => {
  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    localStorage.removeItem("pomitka:theme");
    document.body.replaceChildren();
  });

  it.each(["light", "dark"] as const)(
    "passes its own rules and keeps text at 4.5:1 in the %s theme",
    async (theme) => {
      await mount(theme);

      await expect(walk()).resolves.toStrictEqual(clean);
    }
  );

  it("draws the focus ring for keys and none for clicks", async () => {
    await mount("light");
    document.querySelector<HTMLElement>("#fix")?.focus();
    await userEvent.keyboard("{Tab}");
    query(SEL.badge).focus();

    const badge = focused().key;
    const ring =
      getComputedStyle(query(SEL.badge)).boxShadow.split("0px 0px 0px").length -
      1;

    await press("{Enter}");
    await press("{ArrowRight}");

    const tab = focused();

    await press("{ArrowDown}");

    const row = focused();

    await press("{Escape}");
    await userEvent.click(query(SEL.badge));
    await motion();
    await userEvent.click(query(SEL.row));
    await motion();

    const RING = "solid 2px 2px";

    const clicked = focused().outline;

    expect([
      badge,
      ring,
      tab,
      row.key.startsWith("list:row:"),
      row.outline,
      clicked === "" || clicked.startsWith("none "),
    ]).toStrictEqual([
      "badge:open",
      2,
      { key: "list:tab:review", outline: RING },
      true,
      RING,
      true,
    ]);
  });

  it.runIf(EMULATES_FORCED_COLORS)(
    "keeps text and surface edges under forced colors",
    async () => {
      await media("active");

      try {
        await mount("light");

        await expect(
          walk(async () => await Promise.resolve(unframed()))
        ).resolves.toStrictEqual(clean);
      } finally {
        await media("none");
      }
    }
  );

  it("keeps the list, card and settings inside a 320 px viewport", async () => {
    const { innerHeight: height, innerWidth: width } = window;
    const seen: string[][] = [];

    await page.viewport(320, 256);

    try {
      await mount("light");

      for (const steps of [
        [SEL.badge],
        [SEL.row],
        ["{Escape}", "{Escape}", "{menu}"],
      ]) {
        for (const step of steps) {
          await act(step);
        }

        seen.push(escapes());
      }
    } finally {
      await page.viewport(width, height);
    }

    expect(seen).toStrictEqual([[], [], []]);
  });
});
