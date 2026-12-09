import { createPomitka } from "../src";
import { flushOf } from "../src/instance";

type Probe = {
  level?: "aa" | "aaa";
  fixture?: string;
  result?: unknown;
  error?: string;
};

const SCOPE: typeof globalThis & { __oracle?: Probe } = globalThis;
const probe = SCOPE.__oracle ?? {};
const WITH_ARIA = /^with-(?<name>aria-.+)$/u;
const FRAME_WAIT_MS = 3000;

const ariaProperty = (name: string): string =>
  name.replaceAll(/-[a-z]/gu, (match) => match.slice(1).toUpperCase());

const defineTestElements = (): void => {
  if (!customElements.get("testutils-element")) {
    customElements.define(
      "testutils-element",
      class extends HTMLElement {
        constructor() {
          super();

          const internals = this.attachInternals();

          if (!this.hasAttribute("no-role")) {
            internals.role = this.getAttribute("with-role") ?? "button";
          }

          for (const attribute of this.attributes) {
            const aria = WITH_ARIA.exec(attribute.name)?.groups?.name;

            if (aria !== undefined) {
              Reflect.set(internals, ariaProperty(aria), attribute.value);
            }
          }
        }
      }
    );
  }
};

const framesLoaded = async (root: Element): Promise<void> => {
  const frames = [...root.querySelectorAll("iframe")];

  await Promise.all(
    frames.map(async (frame) => {
      await new Promise<void>((resolve) => {
        frame.addEventListener(
          "load",
          () => {
            resolve();
          },
          { once: true }
        );

        setTimeout(resolve, FRAME_WAIT_MS);
      });
    })
  );
};

const snippet = (el: Element): string => {
  const html = el.outerHTML;
  const open = html.indexOf(">") + 1;
  const head =
    open > 0 && open < 200 ? html.slice(0, open) : html.slice(0, 200);

  return head.replaceAll(/\s+/gu, " ");
};

const instant = (): boolean =>
  document.body !== null &&
  document.body.querySelector("iframe, object, embed, video, audio") === null &&
  [...document.images].every((img) => img.complete);

const settle = async (
  instance: ReturnType<typeof createPomitka>
): Promise<void> => {
  const flush = flushOf(instance);

  if (flush !== undefined && instant()) {
    await flush();

    if (await instance.settled(0)) {
      return;
    }
  }

  await instance.settled();
};

const run = async (): Promise<void> => {
  try {
    if (probe.fixture !== undefined) {
      defineTestElements();

      const fixture = document.querySelector("#fixture");

      if (fixture) {
        fixture.innerHTML = probe.fixture;
        await framesLoaded(fixture);
      }
    }

    const instance = createPomitka({
      id: "oracle",
      level: probe.level ?? "aa",
    });

    if (instance.destroyed()) {
      probe.error = "no body";

      return;
    }

    await settle(instance);

    probe.result = {
      issues: instance.issues().map((issue) => ({
        el: issue.el,
        html: snippet(issue.el),
        reason: issue.reason ?? "",
        rule: issue.rule,
        tag: issue.el.localName,
        tier: issue.tier,
      })),
    };

    instance.destroy();
  } catch (error) {
    probe.error = String(error);
  }
};

void run();
