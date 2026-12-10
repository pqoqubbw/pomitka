import { RULES } from "../src/rules";
import type { Target } from "../src/types";
import { createEngine } from "../src/watch/engine";

type Transform =
  | "div"
  | "contents"
  | "shadow"
  | "attributes"
  | "classes"
  | "iframe";

type Layout = Transform | "base";

const FRAME_MS = 5000;

const STATIC_RULES = RULES.filter((rule) => rule.scope !== "live");

const parsed = (html: string): HTMLDivElement => {
  const box = document.createElement("div");

  box.innerHTML = html;

  return box;
};

const reorder = (box: HTMLElement): void => {
  for (const el of box.querySelectorAll("*")) {
    const pairs = [...el.attributes].map((attr) => [attr.name, attr.value]);

    for (const [attrName] of pairs) {
      el.removeAttribute(attrName ?? "");
    }

    for (const [attrName, attrValue] of pairs.toReversed()) {
      el.setAttribute(attrName ?? "", attrValue ?? "");
    }
  }
};

const declarations = (el: HTMLElement): string => {
  const list: string[] = [];

  for (const property of el.style) {
    const valueOf = el.style.getPropertyValue(property);

    if (valueOf === "") {
      return el.style.cssText;
    }

    list.push(`${property}: ${valueOf} !important`);
  }

  return list.join("; ");
};

const toClasses = (box: HTMLElement): HTMLStyleElement => {
  const sheet = document.createElement("style");
  const rules: string[] = [];

  for (const [index, el] of [
    ...box.querySelectorAll<HTMLElement>("[style]"),
  ].entries()) {
    const className = `x-inv-${index}`;

    rules.push(`.${className} { ${declarations(el)} }`);
    el.removeAttribute("style");
    el.classList.add(className);
  }

  sheet.textContent = rules.join("\n");

  return sheet;
};

const mount = (box: HTMLElement, layout: Layout): void => {
  const nodes = [...box.childNodes];

  if (layout === "div" || layout === "contents") {
    const wrapper = document.createElement("div");

    if (layout === "contents") {
      wrapper.style.display = "contents";
    }

    wrapper.append(...nodes);
    document.body.append(wrapper);

    return;
  }

  if (layout === "shadow") {
    const host = document.createElement("div");

    host.attachShadow({ mode: "open" }).append(...nodes);
    document.body.append(host);

    return;
  }

  document.body.append(...nodes);
};

const settle = async (
  target: Target
): Promise<{
  issues: () => { el: Element; rule: string; tier: string }[];
  stop: () => void;
}> => {
  const engine = createEngine({
    ignore: [],
    isOwn: (el) => el.localName.startsWith("pomitka"),
    root: document.body,
    rules: STATIC_RULES,
    target,
  });

  await new Promise<void>((resolve) => {
    const unsubscribe = engine.subscribe((_changed, partial) => {
      if (partial !== true) {
        unsubscribe();
        resolve();
      }
    });

    engine.start();
  });

  return { issues: () => [...engine.issues.values()], stop: engine.stop };
};

const frameReady = (frame: HTMLIFrameElement): boolean => {
  const doc = frame.contentDocument;

  return (
    doc !== null &&
    doc.readyState === "complete" &&
    (doc.URL !== "about:blank" || !frame.hasAttribute("srcdoc"))
  );
};

const nextLoad = async (frame: HTMLIFrameElement): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`an iframe did not load within ${FRAME_MS} ms`));
    }, FRAME_MS);

    frame.addEventListener(
      "load",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
};

const framesLoaded = async (frame: HTMLIFrameElement): Promise<void> => {
  if (!frameReady(frame)) {
    await nextLoad(frame);
    await framesLoaded(frame);
  }
};

const findings = async (
  html: string,
  layout: Layout,
  target: Target
): Promise<string[]> => {
  const box = parsed(html);

  if (layout === "attributes") {
    reorder(box);
  }

  const sheet = layout === "classes" ? toClasses(box) : null;
  const keys = new Map(
    [...box.querySelectorAll("*")].map((el, index) => [el, index])
  );

  const images = [...box.querySelectorAll("img")];
  const frames = [...box.querySelectorAll("iframe")];

  if (sheet) {
    document.head.append(sheet);
  }

  mount(box, layout);

  await Promise.all(
    images.map(async (img) => {
      await img.decode().catch(() => null);
    })
  );

  await Promise.all(frames.map(framesLoaded));

  const engine = await settle(target);
  const found = engine.issues().flatMap((issue) => {
    const key = keys.get(issue.el);

    return key === undefined ? [] : [`${key} ${issue.rule} ${issue.tier}`];
  });

  engine.stop();
  sheet?.remove();
  document.body.replaceChildren();

  return found;
};

export type { Layout, Transform };
export { findings };
