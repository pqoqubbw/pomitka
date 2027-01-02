import "./edge-elements";
import { tagOf } from "../src/core/dom";
import { replayBusy, replayIdle } from "../src/core/replay";
import { RULES } from "../src/rules";
import { UNSEEN_REASON } from "../src/rules/contrast";
import type { Target } from "../src/types";
import { createEngine } from "../src/watch/engine";
import type { Engine } from "../src/watch/engine";
import { replayed } from "./replayed";

type Transform =
  | "div"
  | "contents"
  | "shadow"
  | "split"
  | "slots"
  | "attributes"
  | "classes"
  | "iframe"
  | "scroll"
  | "scheme";

type Layout = Exclude<Transform, "iframe"> | "base";

type Found = Record<string, string[]>;

const FRAME_MS = 5000;

const HELD_PATH = "/__pomitka/hold/";

const SPACER = "height:300vh;width:300vw";

const PAINT = [
  "color",
  "background-color",
  "background-image",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "outline-color",
  "text-decoration-color",
  "caret-color",
  "fill",
  "stroke",
  "opacity",
  "filter",
  "box-shadow",
  "text-shadow",
  "accent-color",
  "color-scheme",
] as const;

const STATIC_RULES = RULES.filter((rule) => rule.scope !== "live");

const rulesOf = (only: readonly string[] | undefined) =>
  only === undefined
    ? STATIC_RULES
    : STATIC_RULES.filter((rule) => only.includes(rule.meta.id));

const parsed = (html: string): HTMLDivElement => {
  const box = document.createElement("div");

  box.innerHTML = html;

  return box;
};

const deep = (el: Element): Element[] => [
  el,
  ...(el.shadowRoot ? [...el.shadowRoot.children].flatMap(deep) : []),
  ...[...el.children].flatMap(deep),
];

const openModals = (nodes: readonly Element[]): void => {
  for (const el of nodes.flatMap(deep)) {
    if (
      el instanceof HTMLDialogElement &&
      Object.hasOwn(el.dataset, "modal") &&
      !el.open
    ) {
      el.showModal();
    }
  }
};

const attachShadows = (root: ParentNode): void => {
  for (const template of root.querySelectorAll<HTMLTemplateElement>(
    "template[shadowrootmode]"
  )) {
    const host = template.parentElement;

    if (host && !host.shadowRoot) {
      const shadow = host.attachShadow({ mode: "open" });

      shadow.append(template.content.cloneNode(true));
      template.remove();
      attachShadows(shadow);
    }
  }
};

const HOSTS =
  "article, aside, blockquote, body, div, footer, h1, h2, h3, h4, h5, h6, header, main, nav, p, section, span";

const ownWords = (el: Element): boolean =>
  [...el.childNodes].some(
    (node) => node instanceof Text && node.data.trim() !== ""
  );

const hostsIn = (box: HTMLElement): Element[] =>
  [...box.querySelectorAll(HOSTS)].filter(
    (el) => el.shadowRoot === null && el.childElementCount > 0
  );

const split = (box: HTMLElement): void => {
  for (const el of hostsIn(box)) {
    if (!ownWords(el)) {
      const nodes = [...el.childNodes];

      el.attachShadow({ mode: "open" }).append(...nodes);
    }
  }
};

const throughSlots = (box: HTMLElement): void => {
  for (const el of hostsIn(box)) {
    el.attachShadow({ mode: "open" }).append(document.createElement("slot"));
  }
};

const reorder = (box: HTMLElement): void => {
  for (const el of box.querySelectorAll("*")) {
    const attrs = [...el.attributes].map((attr) => ({
      name: attr.name,
      space: attr.namespaceURI,
      value: attr.value,
    }));

    for (const attr of attrs) {
      el.removeAttribute(attr.name);
    }

    for (const attr of attrs.toReversed()) {
      if (attr.space === null) {
        el.setAttribute(attr.name, attr.value);
      } else {
        el.setAttributeNS(attr.space, attr.name, attr.value);
      }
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

  if (layout === "scroll") {
    const spacer = document.createElement("div");

    spacer.dataset.pomitkaIgnore = "";
    spacer.style.cssText = SPACER;
    document.body.append(spacer);
  }
};

const settle = async (
  target: Target,
  only: readonly string[] | undefined
): Promise<Engine> => {
  const engine = createEngine({
    ignore: [],
    isOwn: (el) => tagOf(el).startsWith("pomitka"),
    root: document.body,
    rules: rulesOf(only),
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

  await replayed(engine);

  return engine;
};

const loadOf = async (frame: HTMLIFrameElement): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`an iframe did not load within ${FRAME_MS} ms`));
    }, FRAME_MS);

    const done = (): void => {
      clearTimeout(timer);
      resolve();
    };

    frame.addEventListener("load", done, { once: true });
    frame.addEventListener("error", done, { once: true });
  });
};

const nextFrame = async (): Promise<void> => {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
};

const QUIET_ROUNDS = 60;

const quiet = async (engine: Engine, round = 0): Promise<void> => {
  await nextFrame();
  await nextFrame();
  await replayIdle();
  await engine.flushNow();

  if (engine.idle() && !replayBusy()) {
    return;
  }

  if (round >= QUIET_ROUNDS) {
    throw new Error(
      `the engine still had work after ${QUIET_ROUNDS} flushes; if a timer keeps the fixture changing, list it in RESTLESS in edges/all.ts with the reason`
    );
  }

  await quiet(engine, round + 1);
};

const SCROLLABLE = new Set(["auto", "scroll"]);

const scrollsDown = (el: Element): boolean =>
  SCROLLABLE.has(getComputedStyle(el).overflowY) &&
  el.scrollHeight > el.clientHeight;

const scrollsAcross = (el: Element): boolean =>
  SCROLLABLE.has(getComputedStyle(el).overflowX) &&
  el.scrollWidth > el.clientWidth;

const scrollable = (el: Element): boolean =>
  scrollsDown(el) || scrollsAcross(el);

const scrollersIn = (root: ParentNode): Element[] =>
  [...root.querySelectorAll("*")].flatMap((el) => [
    ...(scrollable(el) ? [el] : []),
    ...(el.shadowRoot ? scrollersIn(el.shadowRoot) : []),
  ]);

const scrollAll = (share: number): void => {
  const page = document.scrollingElement ?? document.documentElement;

  for (const el of [page, ...scrollersIn(document.body)]) {
    if (el === page || scrollsDown(el)) {
      el.scrollTop = (el.scrollHeight - el.clientHeight) * share;
    }

    if (el === page || scrollsAcross(el)) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) * share;
    }
  }
};

const STOPS = [
  ["scroll-third", 1 / 3],
  ["scroll-two-thirds", 2 / 3],
  ["scroll-end", 1],
  ["scroll-back", 0],
] as const;

const FRESH = [
  ["scroll-fresh-third", 1 / 3],
  ["scroll-fresh-two-thirds", 2 / 3],
  ["scroll-fresh", 1],
] as const;

type Mounted = {
  keys: Map<Element, number>;
  done: () => void;
};

const mounted = async (html: string, layout: Layout): Promise<Mounted> => {
  const box = parsed(html);

  attachShadows(box);

  if (layout === "attributes") {
    reorder(box);
  }

  const sheet = layout === "classes" ? toClasses(box) : null;
  const nodes = [...box.children];

  const inside = nodes.flatMap(deep);
  const early = new Map(inside.map((el, index) => [el, index]));

  if (layout === "split") {
    split(box);
  }

  if (layout === "slots") {
    throughSlots(box);
  }

  const images = inside.filter(
    (el): el is HTMLImageElement =>
      el instanceof HTMLImageElement && !el.src.includes(HELD_PATH)
  );
  const frames = inside
    .filter(
      (el): el is HTMLIFrameElement =>
        el instanceof HTMLIFrameElement && el.hasAttribute("srcdoc")
    )
    .map(loadOf);

  if (sheet) {
    document.head.append(sheet);
  }

  mount(box, layout);
  openModals(nodes);

  await Promise.all(
    images.map(async (img) => {
      await img.decode().catch(() => null);
    })
  );

  await Promise.all(frames);

  const keys =
    layout === "slots"
      ? early
      : new Map(
          nodes.flatMap((node) => deep(node)).map((el, index) => [el, index])
        );

  return {
    done: () => {
      for (const dialog of document.querySelectorAll("dialog")) {
        dialog.close();
      }

      scrollAll(0);
      sheet?.remove();
      document.body.replaceChildren();
    },
    keys,
  };
};

const listOf = (engine: Engine, keys: ReadonlyMap<Element, number>): string[] =>
  [...engine.issues.values()].flatMap((issue) => {
    const key = keys.get(issue.el);

    return key === undefined ? [] : [`${key} ${issue.rule} ${issue.tier}`];
  });

const freshOf = (
  engine: Engine,
  keys: ReadonlyMap<Element, number>,
  seen: readonly string[]
): string[] =>
  [...engine.issues.values()].flatMap((issue) => {
    const name = `${keys.get(issue.el) ?? ""} ${issue.rule}`;
    const sure = `${name} certain`;

    if (!keys.has(issue.el)) {
      return [];
    }

    return issue.reason === UNSEEN_REASON && seen.includes(sure)
      ? [sure]
      : [`${name} ${issue.tier}`];
  });

const paintOf = (keys: ReadonlyMap<Element, number>): string[] =>
  [...keys].map(([el, key]) => {
    const style = getComputedStyle(el);
    const parent = el.parentElement ? keys.get(el.parentElement) : undefined;
    const paint = PAINT.map((name) => style.getPropertyValue(name)).join("|");

    return `${key} ${parent ?? -1} ${paint}`;
  });

const scrolled = async (
  html: string,
  target: Target,
  only: readonly string[] | undefined
): Promise<Found> => {
  const page = await mounted(html, "scroll");
  const live = await settle(target, only);
  const found: Found = { "scroll-start": listOf(live, page.keys) };

  for (const [phase, share] of STOPS) {
    scrollAll(share);
    await quiet(live);
    found[phase] = listOf(live, page.keys);
  }

  live.stop();

  for (const [phase, share] of FRESH) {
    scrollAll(share);

    const fresh = await settle(target, only);

    await quiet(fresh);
    found[phase] = freshOf(fresh, page.keys, found["scroll-start"] ?? []);
    fresh.stop();
  }

  page.done();

  return found;
};

const painted = async (
  html: string,
  target: Target,
  only: readonly string[] | undefined
): Promise<Found> => {
  const page = await mounted(html, "base");
  const engine = await settle(target, only);
  const found = listOf(engine, page.keys);
  const paint = paintOf(page.keys);

  engine.stop();
  page.done();

  return { scheme: found, "scheme-paint": paint };
};

const findings = async (
  html: string,
  layout: Layout,
  target: Target,
  only?: readonly string[]
): Promise<Found> => {
  if (layout === "scroll") {
    return await scrolled(html, target, only);
  }

  if (layout === "scheme") {
    return await painted(html, target, only);
  }

  const page = await mounted(html, layout);
  const engine = await settle(target, only);
  const found = listOf(engine, page.keys);

  engine.stop();
  page.done();

  return { [layout]: found };
};

export type { Found, Layout, Transform };
export { findings };
