import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { nextFrame } from "../src/live/keyboard";
import {
  anchorUnderHeader,
  STILL_FRAMES,
} from "../src/rules/anchor-under-header";
import type { Finding, LiveContext } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, parkPointer } from "./helpers";

const POLL = { interval: 50, timeout: 3000 };

const START = location.href;

const HEADER =
  "position: fixed; top: 0; left: 0; right: 0; height: 60px; z-index: 5";

const SPACE = '<div style="height: 1200px"></div>';

const LINKS = `
  <nav style="position: fixed; bottom: 0; left: 0; right: 0; height: 30px; background: white; z-index: 6; display: flex; gap: 8px; font: 12px sans-serif">
    <a id="to-plain" href="#plain">plain</a>
    <a id="to-margined" href="#margined">margined</a>
    <a id="to-prevented" href="#prevented" onclick="event.preventDefault()">prevented</a>
    <a id="to-named" href="#old-name">named</a>
    <a id="to-encoded" href="#caf%C3%A9">encoded</a>
    <a id="to-missing" href="#nowhere">missing</a>
    <a id="to-other" href="/elsewhere#plain" onclick="event.preventDefault()">other page</a>
  </nav>
`;

const element = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);

  if (!el) {
    throw new Error(`missing ${selector}`);
  }

  return el;
};

const jumpMeasured = async (frame = 0): Promise<void> => {
  if (frame <= STILL_FRAMES + 1) {
    await nextFrame();
    await jumpMeasured(frame + 1);
  }
};

const jump = async (selectors: readonly string[]): Promise<void> => {
  for (const selector of selectors) {
    await userEvent.click(element(selector));
    await jumpMeasured();
  }
};

describe("anchor-under-header", () => {
  let engine: Engine | null = null;

  beforeEach(async () => {
    await parkPointer();
  });

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.documentElement.style.scrollPaddingTop = "";
    history.replaceState(null, "", START);
    scrollTo(0, 0);
  });

  it("flags a target that lands under a fixed header", async () => {
    document.body.innerHTML = `
      <section>
        <header style="${HEADER}; background: white">site</header>
        ${SPACE}
        <h2 id="plain" data-expect="anchor-under-header:improve">plain</h2>
        ${SPACE}
        <h2 id="margined" style="scroll-margin-top: 70px">margined</h2>
        ${SPACE}
        <h2 id="prevented">prevented</h2>
        ${SPACE}
        <a name="old-name" data-expect="anchor-under-header:improve" style="display: block">named</a>
        ${SPACE}
        <h2 id="café" data-expect="anchor-under-header:improve">encoded</h2>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    const current = await audit("aa", [anchorUnderHeader]);

    engine = current;

    await jump([
      "#to-plain",
      "#to-margined",
      "#to-prevented",
      "#to-named",
      "#to-encoded",
      "#to-missing",
      "#to-other",
    ]);

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);

    const issue = [...current.issues.values()].find(
      (found) => found.el.id === "plain"
    );

    expect(issue?.tier).toBe("improve");
    expect(Number(issue?.data?.margin)).toBeGreaterThanOrEqual(60);
  });

  it("stays quiet with scroll-padding-top, a clear header or a sticky header that holds the target", async () => {
    document.documentElement.style.scrollPaddingTop = "64px";

    document.body.innerHTML = `
      <section>
        <header style="${HEADER}; background: white">site</header>
        ${SPACE}
        <h2 id="plain">plain</h2>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    const current = await audit("aa", [anchorUnderHeader]);

    engine = current;
    await jump(["#to-plain"]);

    document.documentElement.style.scrollPaddingTop = "";

    document.body.innerHTML = `
      <section>
        <header style="${HEADER}">clear header</header>
        ${SPACE}
        <h2 id="plain">plain</h2>
        ${SPACE}
        <div style="position: sticky; top: 0; background: white"><h2 id="margined">inside sticky</h2></div>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    await jump(["#to-plain", "#to-margined"]);
    await current.flushNow();

    expect(mismatches(current, "aa")).toStrictEqual([]);
    expect([...current.issues.values()]).toStrictEqual([]);
  });

  it("clears the finding when the target gets a scroll margin", async () => {
    document.body.innerHTML = `
      <section>
        <header style="${HEADER}; background: white">site</header>
        ${SPACE}
        <h2 id="plain">plain</h2>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    const current = await audit("aa", [anchorUnderHeader]);

    engine = current;
    await jump(["#to-plain"]);

    await expect.poll(() => [...current.issues.values()].length, POLL).toBe(1);

    element("#plain").style.scrollMarginTop = "64px";
    history.replaceState(null, "", START);
    scrollTo(0, 0);
    await jump(["#to-plain"]);

    await expect.poll(() => [...current.issues.values()].length, POLL).toBe(0);
  });

  it("measures from the content box, so a padded section clears the header", async () => {
    document.body.innerHTML = `
      <section>
        <header style="${HEADER}; background: white">site</header>
        ${SPACE}
        <section id="plain" style="padding-top: 96px"><h2>padded</h2></section>
        ${SPACE}
        <section id="margined" data-expect="anchor-under-header:improve" style="border-top: 10px solid; padding-top: 20px"><h2>thin padding</h2></section>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    const current = await audit("aa", [anchorUnderHeader]);

    engine = current;
    await jump(["#to-plain", "#to-margined"]);

    await expect.poll(() => mismatches(current, "aa"), POLL).toStrictEqual([]);

    const [issue] = current.issues.values();

    expect(Number(issue?.data?.overlap)).toBeGreaterThanOrEqual(29);
    expect(Number(issue?.data?.overlap)).toBeLessThanOrEqual(31);
  });

  it("does nothing after cleanup, even for a jump already under way", async () => {
    document.body.innerHTML = `
      <section>
        <header style="${HEADER}; background: white">site</header>
        ${SPACE}
        <h2 id="plain">plain</h2>
        ${SPACE}
        ${SPACE}
        ${LINKS}
      </section>
    `;

    const reports: (Finding | null)[] = [];
    const ctx = {
      doc: document,
      guard:
        <A extends unknown[]>(handler: (...args: A) => unknown) =>
        (...args: A): void => {
          handler(...args);
        },
      isOwn: () => false,
      report: (_el: Element, _rule: string, finding: Finding | null) => {
        reports.push(finding);
      },
      win: window,
    } as unknown as LiveContext;
    const link = element("#to-plain");

    const live = anchorUnderHeader.watch?.(ctx);

    link.addEventListener("click", () => live?.(), { once: true });
    await userEvent.click(link);
    await jumpMeasured();

    expect(reports).toStrictEqual([]);

    const again = anchorUnderHeader.watch?.(ctx);

    history.replaceState(null, "", START);
    scrollTo(0, 0);
    await userEvent.click(link);
    await nextFrame();
    again?.();
    await jumpMeasured();

    expect(reports).toStrictEqual([]);
  });
});
