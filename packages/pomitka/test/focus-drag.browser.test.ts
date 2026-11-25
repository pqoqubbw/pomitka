import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { dragging } from "../src/rules/dragging";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 5000 };
const LATE_MS = 450;
const MARGIN_MS = 50;
const LONG = 60_000;

const CSS = `
  .list { list-style: none; margin: 0; padding: 0; width: 240px; }
  .list li { user-select: none; height: 32px; display: flex; gap: 4px; align-items: center; }
  .group { display: flex; width: 400px; height: 60px; }
  .group .left { width: 150px; }
  .group .right { flex: 1; }
  .group [role="separator"] { width: 8px; background: #888; user-select: none; }
  .track { position: relative; width: 300px; height: 20px; }
  .track [role="slider"] { position: absolute; left: 0; width: 20px; height: 20px; background: #333; }
`;

const pause = async (ms: number): Promise<void> => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
};

const frame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const judged = async (): Promise<void> => {
  await pause(LATE_MS + MARGIN_MS);

  await Promise.all(
    document.getAnimations().map(async (animation) => await animation.finished)
  );

  await frame();
  await frame();
};

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const sortable = (list: HTMLElement, reorder: boolean): void => {
  let drag: { li: HTMLElement; y: number } | null = null;

  list.addEventListener("pointerdown", (event) => {
    const target = event.target as Element;
    const li = target.closest("li");

    if (!li || target.closest("button")) {
      return;
    }

    drag = { li, y: event.clientY };
    li.setPointerCapture(event.pointerId);
  });

  list.addEventListener("pointermove", (event) => {
    if (drag) {
      drag.li.style.transform = `translateY(${event.clientY - drag.y}px)`;
    }
  });

  list.addEventListener("pointerup", (event) => {
    if (!drag) {
      return;
    }

    const { li } = drag;

    drag = null;
    li.style.transform = "";

    const items = [...list.children];
    const over = items.find((item) => {
      const rect = item.getBoundingClientRect();

      return (
        item !== li && event.clientY >= rect.top && event.clientY <= rect.bottom
      );
    });

    if (reorder && over) {
      over.after(li);
    }
  });
};

const resizable = (group: HTMLElement): void => {
  const handle = group.querySelector<HTMLElement>('[role="separator"]');
  const left = group.querySelector<HTMLElement>(".left");
  let start: { x: number; width: number } | null = null;

  handle?.addEventListener("pointerdown", (event) => {
    start = { width: left?.offsetWidth ?? 0, x: event.clientX };
    handle.setPointerCapture(event.pointerId);
  });

  handle?.addEventListener("pointermove", (event) => {
    if (start && left) {
      left.style.width = `${start.width + event.clientX - start.x}px`;
    }
  });

  handle?.addEventListener("pointerup", () => {
    start = null;
  });
};

const slider = (track: HTMLElement): void => {
  const thumb = track.querySelector<HTMLElement>('[role="slider"]');
  let on = false;

  thumb?.addEventListener("pointerdown", (event) => {
    on = true;
    thumb.setPointerCapture(event.pointerId);
  });

  thumb?.addEventListener("pointermove", (event) => {
    if (on) {
      const left = event.clientX - track.getBoundingClientRect().left;

      thumb.style.left = `${left}px`;
      thumb.setAttribute("aria-valuenow", String(Math.round(left)));
    }
  });

  thumb?.addEventListener("pointerup", () => {
    on = false;
  });
};

const ITEMS = (prefix: string, extra = ""): string =>
  ["a", "b", "c"]
    .map(
      (name, index) =>
        `<li id="${prefix}-${index}"${prefix === "plain" && index === 0 ? ' data-expect="dragging:review"' : ""}><span>item ${name}</span>${extra}</li>`
    )
    .join("");

const drag = async (
  from: string,
  to: string,
  options: Record<string, unknown> = {}
): Promise<void> => {
  await userEvent.dragAndDrop(element(from), element(to), {
    steps: 6,
    ...options,
  });

  await judged();
};

const CORNER = {
  sourcePosition: { x: 6, y: 6 },
  targetPosition: { x: 6, y: 6 },
};

let engine: Engine | null = null;

describe("live dragging checks", () => {
  beforeEach(async () => {
    await parkPointer();

    const style = document.createElement("style");

    style.dataset.test = "";
    style.textContent = CSS;
    document.head.append(style);
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.head.querySelector("style[data-test]")?.remove();
  });

  it(
    "reviews lists and splitters that only move by dragging",
    async () => {
      document.body.innerHTML = `<section>
        <div><ul class="list" id="plain">${ITEMS("plain")}</ul></div>
        <div><div class="group" id="split"><div class="left">left</div><div role="separator" aria-orientation="vertical" tabindex="0" aria-valuenow="40" id="handle" data-expect="dragging:review"></div><div class="right" id="split-right">right</div></div></div>
      </section>`;

      sortable(element("#plain"), true);
      resizable(element("#split"));
      engine = await audit("aa", [dragging]);

      await drag("#plain-0", "#plain-2", CORNER);
      await drag("#handle", "#split-right");

      expect(element("#plain").lastElementChild?.id).toBe("plain-0");

      await expect
        .poll(() => engine && mismatches(engine, "aa"), POLL)
        .toStrictEqual([]);
    },
    LONG
  );

  it(
    "stays quiet with move buttons, menus, snap backs, sliders, text and native ranges",
    async () => {
      document.body.innerHTML = `<section>
        <div><ul class="list" id="buttons">${ITEMS("buttons", "<button>move up</button><button>move down</button>")}</ul></div>
        <div><ul class="list" id="menus">${ITEMS("menus", '<button aria-haspopup="menu" aria-label="item actions">⋮</button>')}</ul></div>
        <div><ul class="list" id="snap">${ITEMS("snap")}</ul></div>
        <div><div class="group" id="split"><div class="left">left <button aria-label="collapse left panel">«</button></div><div role="separator" tabindex="0" id="handle"></div><div class="right" id="split-right">right</div></div></div>
        <div><div class="track" id="track"><span role="slider" aria-label="volume" aria-valuenow="0" tabindex="0" id="thumb"></span></div><span id="track-end">end</span></div>
        <p id="text-a">some text to select across</p><p id="text-b">and a second paragraph</p>
        <input type="range" id="range" aria-label="level"><span id="range-end">end</span>
      </section>`;

      sortable(element("#buttons"), true);
      sortable(element("#menus"), true);
      sortable(element("#snap"), false);
      resizable(element("#split"));
      slider(element("#track"));
      engine = await audit("aa", [dragging]);

      await drag("#buttons-0", "#buttons-2", CORNER);
      await drag("#menus-0", "#menus-2", CORNER);
      await drag("#snap-0", "#snap-2", CORNER);
      await drag("#handle", "#split-right");
      await drag("#thumb", "#track-end");
      await drag("#text-a", "#text-b");
      await drag("#range", "#range-end");

      expect(element("#buttons").lastElementChild?.id).toBe("buttons-0");

      await engine.flushNow();

      await expect
        .poll(() => engine && mismatches(engine, "aa"), POLL)
        .toStrictEqual([]);

      expect(engine.issues.size).toBe(0);
    },
    LONG
  );
});
