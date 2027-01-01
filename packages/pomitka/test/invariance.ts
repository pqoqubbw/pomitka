import { commands } from "vitest/browser";

import type { Target } from "../src/types";
import { findings } from "./invariance-dom";
import type { Found, Layout, Transform } from "./invariance-dom";
import { probeResult } from "./probe-state";
import { SHADOW_SAFE } from "./shadow-safe";

type Fixture = {
  name: string;
  html?: string;
  src?: string;
  level?: Target;
  rules?: readonly string[];
  skip?: readonly Transform[];
  skipFresh?: boolean;
  why?: string;
};

type Outcome = {
  fixture: string;
  transform: Transform;
  phase?: string;
  missing: string[];
  extra: string[];
};

type Checked = { fixture: Fixture; base: string[]; outcomes: Outcome[] };

type Scheme = "dark" | null;

const STRUCTURE: readonly Transform[] = [
  "div",
  "contents",
  "shadow",
  "split",
  "slots",
  "attributes",
  "classes",
  "iframe",
];

const TRANSFORMS: readonly Transform[] = [...STRUCTURE, "scroll", "scheme"];

const SCROLL_PHASES = [
  "scroll-third",
  "scroll-two-thirds",
  "scroll-end",
  "scroll-back",
  "scroll-fresh-third",
  "scroll-fresh-two-thirds",
  "scroll-fresh",
] as const;

const SHADOW_KEEPS = new Set(SHADOW_SAFE);

const SHADOW_BLIND = new Set(["orientation-lock", "target", "toolbar-name"]);

const INLINE_ONLY: Partial<Record<Transform, ReadonlySet<string>>> = {
  classes: new Set(["spacing"]),
};

const NESTED: ReadonlySet<Transform> = new Set(["slots", "split"]);

const PAINTED: ReadonlySet<string> = new Set([
  "contrast",
  "placeholder-contrast",
  "non-text-contrast",
]);

const nests = ({ html = "", rules }: Fixture, transform: Transform): boolean =>
  (rules === undefined || rules.some((rule) => PAINTED.has(rule))) &&
  (transform === "slots" || !html.includes("<style"));

const PROBE = "/packages/pomitka/test/invariance-probe.ts";
const BASE = "/packages/pomitka/test/";
const WAIT_MS = 60_000;
const FRAMES = 4;
const TESTER_CSS =
  "html { padding: 0; margin: 0; } body { padding: 0; margin: 0; min-height: 100vh; }";

const BASE_MS = 30_000;

const LOCAL_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='480'%3E%3Crect width='480' height='480' fill='white'/%3E%3C/svg%3E";

const within = async <T>(
  work: Promise<T>,
  ms: number,
  label: string
): Promise<T> => {
  let timer = 0;

  try {
    return await Promise.race([
      work,
      new Promise<never>((_resolve, reject) => {
        timer = window.setTimeout(() => {
          reject(new Error(`${label} did not finish within ${ms} ms`));
        }, ms);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
};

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

  for (const img of doc.querySelectorAll('img[src^="http"]')) {
    img.setAttribute("src", LOCAL_IMAGE);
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
  layouts: readonly Layout[]
): Promise<Found> => {
  const frame = document.createElement("iframe");

  frame.style.cssText = `position:fixed;top:0;left:0;border:0;pointer-events:none;width:${window.innerWidth}px;height:${window.innerHeight}px`;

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
      layouts,
      level: fixture.level ?? "aa",
      rules: fixture.rules,
    });

    const script = doc.createElement("script");

    script.type = "module";
    script.src = PROBE;
    doc.head.append(script);

    const result = await probeResult(win, "__invariance", WAIT_MS).catch(
      (error: unknown) => {
        throw new Error(`${String(error)} on ${fixture.name}`);
      }
    );

    return Object.fromEntries(
      Object.entries(
        typeof result === "object" && result !== null ? result : {}
      ).map(([layout, list]) => [
        layout,
        Array.isArray(list) ? list.map(String) : [],
      ])
    );
  } finally {
    frame.remove();
  }
};

const ruleOf = (item: string): string => item.split(" ")[1] ?? "";

const keyOf = (item: string): string => item.split(" ")[0] ?? "";

const certainOf = (
  found: readonly string[],
  transform: Transform
): string[] => {
  const exempt = INLINE_ONLY[transform];

  return found
    .filter((item) => item.endsWith(" certain"))
    .filter((item) => exempt?.has(ruleOf(item)) !== true)
    .filter((item) => !NESTED.has(transform) || PAINTED.has(ruleOf(item)))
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
    .map((item) =>
      SHADOW_KEEPS.has(ruleOf(item))
        ? item
        : `${keyOf(item)} ${ruleOf(item)} review`
    )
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
      (reviews.has(item) || SHADOW_BLIND.has(ruleOf(item)))
  );

  return [...certain, ...demoted].toSorted();
};

const differ = (
  fixture: Fixture,
  transform: Transform,
  want: readonly string[],
  got: readonly string[],
  phase?: string
): Outcome[] => {
  const missing = want.filter((item) => !got.includes(item));
  const extra = got.filter((item) => !want.includes(item));

  if (missing.length === 0 && extra.length === 0) {
    return [];
  }

  return [
    {
      extra,
      fixture: fixture.name,
      missing,
      ...(phase === undefined ? {} : { phase }),
      transform,
    },
  ];
};

const compare = (
  fixture: Fixture,
  base: readonly string[],
  transform: Transform,
  found: readonly string[]
): Outcome[] => {
  const want = expectedIn(base, transform);

  return differ(fixture, transform, want, comparable(found, want, transform));
};

const judgedOf = (found: readonly string[]): string[] =>
  found
    .filter((item) => item.endsWith(" certain") || item.endsWith(" review"))
    .toSorted();

const compareScroll = (fixture: Fixture, found: Found): Outcome[] => {
  const want = judgedOf(found["scroll-start"] ?? []);

  const phases = SCROLL_PHASES.filter(
    (phase) => fixture.skipFresh !== true || !phase.startsWith("scroll-fresh")
  );

  return phases.flatMap((phase) =>
    differ(fixture, "scroll", want, judgedOf(found[phase] ?? []), phase)
  );
};

const paintMap = (list: readonly string[]): Map<string, [string, string]> =>
  new Map(
    list.map((line) => {
      const [key = "", parent = "", ...rest] = line.split(" ");

      return [key, [parent, rest.join(" ")]];
    })
  );

const repainted = (light: Found, dark: Found): Set<string> => {
  const before = paintMap(light["scheme-paint"] ?? []);
  const after = paintMap(dark["scheme-paint"] ?? []);
  const changed = new Set(
    [...before].flatMap(([key, [, paint]]) =>
      after.get(key)?.[1] === paint ? [] : [key]
    )
  );

  const affected = (key: string, seen: number): boolean => {
    if (changed.has(key)) {
      return true;
    }

    const parent = before.get(key)?.[0] ?? "-1";

    return parent !== "-1" && seen < before.size && affected(parent, seen + 1);
  };

  return new Set([...before.keys()].filter((key) => affected(key, 0)));
};

const compareScheme = (
  fixture: Fixture,
  light: Found,
  dark: Found
): Outcome[] => {
  const moved = repainted(light, dark);
  const steady = (item: string): boolean => !moved.has(keyOf(item));

  return differ(
    fixture,
    "scheme",
    judgedOf(light.scheme ?? []).filter(steady),
    judgedOf(dark.scheme ?? []).filter(steady)
  );
};

const emulate = async (colorScheme: Scheme): Promise<void> => {
  await (
    commands as unknown as {
      media: (options: { colorScheme: Scheme }) => Promise<void>;
    }
  ).media({ colorScheme });
};

const pointerAway = async (): Promise<void> => {
  await (
    commands as unknown as {
      pointer: (
        steps: readonly (readonly ["move", number, number])[]
      ) => Promise<void>;
    }
  ).pointer([["move", -1, -1]]);
};

const pooled = async <T, R>(
  items: readonly T[],
  run: (item: T) => Promise<R>
): Promise<R[]> => {
  const results: R[] = [];
  let next = 0;

  const worker = async (): Promise<void> => {
    for (let index = next; index < items.length; index = next) {
      next += 1;
      results[index] = await run(items[index] as T);
    }
  };

  await Promise.all(Array.from({ length: FRAMES }, worker));

  return results;
};

const ownOf = (
  fixture: Fixture,
  transforms: readonly Transform[]
): Transform[] =>
  transforms.filter(
    (transform) =>
      fixture.skip?.includes(transform) !== true &&
      (!NESTED.has(transform) || nests(fixture, transform))
  );

const checkAll = async (
  listed: readonly Fixture[],
  transforms: readonly Transform[] = TRANSFORMS
): Promise<Checked[]> => {
  const fixtures: Fixture[] = [];

  await pointerAway();
  const bases: string[][] = [];

  for (const item of listed) {
    const fixture = await loaded(item);
    const found = await within(
      findings(
        fixture.html ?? "",
        "base",
        fixture.level ?? "aa",
        fixture.rules
      ),
      BASE_MS,
      `the base audit of ${fixture.name}`
    );

    fixtures.push(fixture);
    bases.push(found.base ?? []);
  }

  const light = await pooled(
    fixtures,
    async (fixture) =>
      await framed(fixture, ownOf(fixture, transforms).map(layoutOf))
  );

  const dark: Found[] = [];

  if (transforms.includes("scheme")) {
    await emulate("dark");

    try {
      dark.push(
        ...(await pooled(fixtures, async (fixture) =>
          ownOf(fixture, transforms).includes("scheme")
            ? await framed(fixture, ["scheme"])
            : {}
        ))
      );
    } finally {
      await emulate(null);
    }
  }

  return fixtures.map((fixture, index) => {
    const base = bases[index] ?? [];
    const found = light[index] ?? {};

    return {
      base,
      fixture,
      outcomes: ownOf(fixture, transforms).flatMap((transform) => {
        if (transform === "scroll") {
          return compareScroll(fixture, found);
        }

        if (transform === "scheme") {
          return compareScheme(fixture, found, dark[index] ?? {});
        }

        return compare(
          fixture,
          base,
          transform,
          found[layoutOf(transform)] ?? []
        );
      }),
    };
  });
};

export type { Checked, Fixture, Outcome };
export { checkAll, STRUCTURE, TRANSFORMS };
