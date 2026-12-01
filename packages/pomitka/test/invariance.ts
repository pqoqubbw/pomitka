import { wait } from "../src/live/keyboard";
import { RULES } from "../src/rules";
import type { Target } from "../src/types";
import { findings } from "./invariance-dom";
import type { Layout, Transform } from "./invariance-dom";

type Fixture = {
  name: string;
  html?: string;
  src?: string;
  level?: Target;
  skip?: readonly Transform[];
};

type Outcome = {
  fixture: string;
  transform: Transform;
  missing: string[];
  extra: string[];
  found?: string[];
};

type Checked = { fixture: Fixture; base: string[]; outcomes: Outcome[] };

const TRANSFORMS: readonly Transform[] = [
  "div",
  "contents",
  "shadow",
  "attributes",
  "classes",
  "iframe",
];

const SHADOW_SAFE = new Set(
  RULES.filter((rule) => rule.meta.shadow === true).map((rule) => rule.meta.id)
);

const SHADOW_BLIND = new Set(["orientation-lock", "target", "toolbar-name"]);

const INLINE_ONLY: Partial<Record<Transform, ReadonlySet<string>>> = {
  classes: new Set(["spacing"]),
};

const PROBE = "/packages/pomitka/test/invariance-probe.ts";
const BASE = "/packages/pomitka/test/";
const WAIT_MS = 60_000;
const FRAMES = 4;
const TESTER_CSS =
  "html { padding: 0; margin: 0; } body { padding: 0; margin: 0; min-height: 100vh; }";

const loaded = async (fixture: Fixture): Promise<Fixture> => {
  if (fixture.src === undefined) {
    return fixture;
  }

  const response = await fetch(`${BASE}${fixture.src}`);
  const doc = new DOMParser().parseFromString(
    await response.text(),
    "text/html"
  );

  for (const script of doc.querySelectorAll("script")) {
    script.remove();
  }

  const styles = [...doc.head.querySelectorAll("style")]
    .map((style) => style.outerHTML)
    .join("");

  return { ...fixture, html: `${styles}${doc.body.innerHTML}` };
};

const layoutOf = (transform: Transform): Layout =>
  transform === "iframe" ? "base" : transform;

const framed = async (
  fixture: Fixture,
  transforms: readonly Transform[]
): Promise<Record<string, string[]>> => {
  const frame = document.createElement("iframe");

  frame.style.cssText = `position:fixed;top:0;left:0;border:0;width:${window.innerWidth}px;height:${window.innerHeight}px`;

  await new Promise<void>((resolve) => {
    frame.addEventListener(
      "load",
      () => {
        resolve();
      },
      { once: true }
    );

    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${TESTER_CSS}</style></head><body></body></html>`;

    document.documentElement.append(frame);
  });

  try {
    const win = frame.contentWindow;
    const doc = frame.contentDocument;

    if (!win || !doc) {
      throw new Error("frame did not load");
    }

    Reflect.set(win, "__invariance", {
      html: fixture.html ?? "",
      layouts: transforms.map(layoutOf),
      level: fixture.level ?? "aa",
    });

    const script = doc.createElement("script");

    script.type = "module";
    script.src = PROBE;
    doc.head.append(script);

    const started = performance.now();

    for (;;) {
      const state: unknown = Reflect.get(win, "__invariance");

      if (typeof state === "object" && state !== null) {
        if ("error" in state) {
          throw new Error(String(state.error));
        }

        if (
          "result" in state &&
          typeof state.result === "object" &&
          state.result !== null
        ) {
          return Object.fromEntries(
            Object.entries(state.result).map(([layout, list]) => [
              layout,
              Array.isArray(list) ? list.map(String) : [],
            ])
          );
        }
      }

      if (performance.now() - started > WAIT_MS) {
        throw new Error(`probe timed out on ${fixture.name}`);
      }

      await wait(20);
    }
  } finally {
    frame.remove();
  }
};

const certainOf = (
  found: readonly string[],
  transform: Transform
): string[] => {
  const exempt = INLINE_ONLY[transform];

  return found
    .filter((item) => item.endsWith(" certain"))
    .filter((item) => exempt?.has(item.split(" ")[1] ?? "") !== true)
    .toSorted();
};

const expectedIn = (
  base: readonly string[],
  transform: Transform
): string[] => {
  const certain = certainOf(base, transform);

  if (transform !== "shadow") {
    return certain;
  }

  return certain
    .map((item) => {
      const [key, rule] = item.split(" ");

      return SHADOW_SAFE.has(rule ?? "") ? item : `${key} ${rule} review`;
    })
    .toSorted();
};

const comparable = (
  found: readonly string[],
  expected: readonly string[],
  transform: Transform
): string[] => {
  const certain = certainOf(found, transform);

  if (transform !== "shadow") {
    return certain;
  }

  const reviews = new Set(found.filter((item) => item.endsWith(" review")));
  const demoted = expected.filter(
    (item) =>
      item.endsWith(" review") &&
      (reviews.has(item) || SHADOW_BLIND.has(item.split(" ")[1] ?? ""))
  );

  return [...certain, ...demoted].toSorted();
};

const compare = (
  fixture: Fixture,
  base: readonly string[],
  transform: Transform,
  found: readonly string[]
): Outcome[] => {
  const want = expectedIn(base, transform);
  const got = comparable(found, want, transform);
  const missing = want.filter((item) => !got.includes(item));
  const extra = got.filter((item) => !want.includes(item));

  return missing.length > 0 || extra.length > 0
    ? [
        {
          extra,
          fixture: fixture.name,
          found: found.filter(
            (item) =>
              item.startsWith("-1 ") ||
              missing.some((miss) => item.startsWith(`${miss.split(" ")[0]} `))
          ),
          missing,
          transform,
        },
      ]
    : [];
};

const checkAll = async (
  listed: readonly Fixture[],
  transforms: readonly Transform[] = TRANSFORMS
): Promise<Checked[]> => {
  const fixtures: Fixture[] = [];
  const bases: string[][] = [];

  for (const item of listed) {
    const fixture = await loaded(item);

    fixtures.push(fixture);

    bases.push(
      await findings(fixture.html ?? "", "base", fixture.level ?? "aa")
    );
  }

  const checked: Checked[] = [];
  let next = 0;

  const worker = async (): Promise<void> => {
    for (;;) {
      const index = next;

      next += 1;

      const fixture = fixtures[index];
      const base = bases[index] ?? [];

      if (!fixture) {
        return;
      }

      const own = transforms.filter(
        (transform) => fixture.skip?.includes(transform) !== true
      );
      const results = await framed(fixture, own);

      checked[index] = {
        base,
        fixture,
        outcomes: own.flatMap((transform) =>
          compare(fixture, base, transform, results[layoutOf(transform)] ?? [])
        ),
      };
    }
  };

  await Promise.all(Array.from({ length: FRAMES }, worker));

  return checked;
};

export type { Checked, Fixture, Outcome };
export { checkAll, TRANSFORMS };
