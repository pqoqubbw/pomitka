import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import type { Browser, CDPSession, Page } from "playwright";
import { rolldown } from "rolldown";

type Mode = "time" | "count" | "rules" | "profile";

type Phase = { wall: number; busy: number; longest: number; tasks: number };

type Sample = {
  page: string;
  label: string;
  mode: Mode;
  elements: number;
  issues: number;
  digest: string;
  phases: Record<string, Phase>;
  heap: number;
  counts: Record<string, number>;
  rules: Record<string, number>;
  walls: Record<string, number>;
};

type TraceEvent = {
  name: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  cat: string;
  args?: { name?: string };
};

type Profile = {
  nodes: {
    id: number;
    callFrame: { functionName: string; url: string; lineNumber: number };
  }[];
  samples: number[];
  timeDeltas: number[];
};

type Bench = {
  createPomitka: (options: object) => {
    settled: (ms?: number) => Promise<boolean>;
    json: () => unknown[];
    destroy: () => void;
  };
  RULES: Record<string, unknown>[];
};

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = path.join(ROOT, "packages/pomitka/src");

const PHASES = [
  "first",
  "text",
  "attr",
  "class",
  "insert",
  "restyle",
  "scroll",
  "clock",
] as const;

const WRAPPED = [
  ["window", "getComputedStyle"],
  ["Element", "computedStyleMap"],
  ["Element", "getBoundingClientRect"],
  ["Element", "getClientRects"],
  ["Element", "checkVisibility"],
  ["Element", "matches"],
  ["Element", "closest"],
  ["Element", "querySelectorAll"],
  ["Document", "querySelectorAll"],
  ["Range", "getBoundingClientRect"],
  ["Range", "getClientRects"],
  ["Document", "elementsFromPoint"],
  ["Document", "elementFromPoint"],
  ["CSSStyleDeclaration", "getPropertyValue"],
] as const;

const argOf = (name: string, fallback: string): string => {
  const index = process.argv.indexOf(`--${name}`);

  return index === -1 ? fallback : (process.argv[index + 1] ?? fallback);
};

const argsOf = (name: string): string[] =>
  process.argv.flatMap((value, index) =>
    value === `--${name}` ? [process.argv[index + 1] ?? ""] : []
  );

const RUNS = Number(argOf("runs", "5"));
const THROTTLE = Number(argOf("throttle", "1"));
const LEVEL = argOf("level", "aa");
const MODE = argOf("mode", "time") as Mode;
const OUT = path.resolve(argOf("out", path.join(ROOT, ".bench")));
const PAGES_DIR = argOf("pages", "");
const ONLY = argsOf("page");
const FIRST_ONLY = process.argv.includes("--first");
const DUMP = process.argv.includes("--dump");
const PROFILE_PHASE = argOf("profile-phase", "");
const PORT = Number(
  argOf("port", String(4600 + Math.floor(Math.random() * 400)))
);

const SOURCES: [string, string][] = (
  argsOf("src").length > 0 ? argsOf("src") : [`head=${SRC}`]
).map((value) => {
  const [label = "", dir = ""] = value.split("=");

  return [label, path.resolve(dir)];
});

const CSS_COLORS = [
  "#111827",
  "#374151",
  "#6b7280",
  "#9ca3af",
  "#d1d5db",
  "#f3f4f6",
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#ca8a04",
  "#7c3aed",
  "#db2777",
];

const repeat = (count: number, item: (index: number) => string): string =>
  Array.from({ length: count }, (_, index) => item(index)).join("");

const doc = (title: string, css: string, body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${css}</style></head><body>${body}</body></html>`;

const sheet = (rules: number): string =>
  repeat(rules, (k) =>
    [
      `.c${k % 400}{color:rgb(${k % 200},40,60);padding:${k % 9}px;transition:${k % 5 === 0 ? "all" : "opacity"} 150ms}`,
      `.c${k % 400}:hover{background:#eee}`,
      `.c${k % 400}:focus-visible{box-shadow:0 0 0 2px blue}`,
      `@media (min-width:${600 + (k % 5) * 100}px){.g${k % 50}>.c${k % 400}{margin:2px}}`,
    ].join("")
  );

const TAGS = [
  (i: number) => `<p class="c${i % 400}">paragraph ${i} with some text</p>`,
  (i: number) => `<a class="c${i % 400}" href="#a${i}">link ${i}</a>`,
  (i: number) => `<button class="c${i % 400}">button ${i}</button>`,
  (i: number) =>
    `<label>field ${i} <input class="c${i % 400}" name="f${i}"></label>`,
  (i: number) =>
    `<img class="c${i % 400}" alt="img ${i}" src="/pix.png" width="8" height="8">`,
  (i: number) => `<span class="c${i % 400}">span ${i}</span>`,
  (i: number) =>
    `<select class="c${i % 400}" aria-label="s${i}"><option>a</option></select>`,
  (i: number) => `<div class="c${i % 400}"><span>nested ${i}</span></div>`,
  (i: number) =>
    `<a class="c${i % 400}" href="#b${i}"><svg width="12" height="12" aria-hidden="true"><path d="M0 0h12v12z"/></svg></a>`,
  (i: number) =>
    `<button class="c${i % 400}" aria-label="close ${i}">x</button>`,
];

const mixed = (count: number): string => {
  const groups: string[] = [];
  let made = 0;

  for (let group = 0; made < count; group += 1) {
    const items: string[] = [];

    for (let item = 0; item < 20 && made < count; item += 1) {
      items.push(TAGS[made % TAGS.length]?.(made) ?? "");
      made += 2;
    }

    groups.push(
      `<section class="g${group % 50}"><h2>group ${group}</h2>${items.join("")}</section>`
    );
  }

  return `<main>${groups.join("")}</main>`;
};

const table = (): string =>
  `<main><h1>Orders</h1><table><caption>Orders</caption><thead><tr>${repeat(8, (c) => `<th scope="col">Column ${c}</th>`)}</tr></thead><tbody>${repeat(
    2000,
    (r) =>
      `<tr class="${r % 2 === 0 ? "even" : "odd"}"><td>${r}</td><td><a href="#o${r}">Order ${r}</a></td><td>Customer name ${r % 97}</td><td><span class="badge b${r % 4}">${["paid", "due", "late", "void"][r % 4]}</span></td><td>$${(r * 37) % 1000}.00</td><td><input type="checkbox" aria-label="select ${r}"></td><td><button class="ghost">Edit</button></td><td><img src="/pix.png" alt="" width="16" height="16"></td></tr>`
  )}</tbody></table></main>`;

const TABLE_CSS =
  "table{border-collapse:collapse;font:14px system-ui}td,th{padding:4px 8px;border-bottom:1px solid #e5e7eb}.odd{background:#f9fafb}.badge{padding:2px 6px;border-radius:9px}.b0{background:#dcfce7;color:#166534}.b1{background:#fef9c3;color:#854d0e}.b2{background:#fee2e2;color:#991b1b}.b3{background:#f3f4f6;color:#9ca3af}.ghost{background:none;border:0;color:#6b7280}";

const deep = (): string =>
  `<main>${repeat(
    25,
    (chain) =>
      `${repeat(300, (d) => `<div class="d${d % 7}">`)}<p>leaf ${chain} <a href="#l${chain}">go</a></p>${"</div>".repeat(300)}`
  )}</main>`;

const forms = (): string =>
  `<main><form>${repeat(250, (g) => {
    const i = g * 6;

    return `<fieldset><legend>Group ${g}</legend><label for="f${i}">Name ${i}</label><input id="f${i}" type="text" autocomplete="name"><label>Email <input type="email" name="e${i}" required aria-describedby="h${i}"></label><p id="h${i}">We never share it.</p><input type="text" placeholder="Search ${i}"><select name="s${i}"><option>One</option><option>Two</option></select><textarea aria-label="Notes ${i}"></textarea><div role="radiogroup" aria-label="Plan ${i}"><label><input type="radio" name="r${i}"> A</label><label><input type="radio" name="r${i}"> B</label></div></fieldset>`;
  })}<button type="submit">Save</button></form></main>`;

const images = (): string =>
  `<main>${repeat(
    600,
    (i) =>
      `<figure><img src="/pix.png" alt="Photo ${i}" width="120" height="80"><figcaption>Caption ${i}</figcaption></figure><a href="#p${i}"><img src="/pix.png" alt="" width="16" height="16"></a><span role="img" aria-label="star ${i}" style="background:url(/pix.png);display:inline-block;width:12px;height:12px"></span><svg role="img" aria-label="icon ${i}" width="16" height="16"><path d="M0 0h16v16z"/></svg><img src="/pix.png" width="40" height="40">`
  )}</main>`;

const shadow = (): string =>
  `<main>${repeat(
    800,
    (i) =>
      `<x-card><template shadowrootmode="open"><style>button{color:#6b7280;background:#fff;padding:2px}</style><div part="box"><slot></slot><button>Action ${i}</button><a href="#s${i}">More</a></div></template><span>Card ${i} text</span></x-card>`
  )}</main>`;

const SPACING = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64];

const tailwindCss = (): string => {
  const out: string[] = [
    "*,::before,::after{box-sizing:border-box;border:0 solid #e5e7eb}",
    ".flex{display:flex}.grid{display:grid}.hidden{display:none}.items-center{align-items:center}.justify-between{justify-content:space-between}.gap-2{gap:.5rem}.gap-4{gap:1rem}.rounded-md{border-radius:.375rem}.rounded-lg{border-radius:.5rem}.border{border-width:1px}.shadow-sm{box-shadow:0 1px 2px rgb(0 0 0/.05)}.font-medium{font-weight:500}.font-semibold{font-weight:600}.text-sm{font-size:.875rem;line-height:1.25rem}.text-xs{font-size:.75rem}.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.transition-colors{transition:color,background-color 150ms}.inline-flex{display:inline-flex}.w-full{width:100%}.h-9{height:2.25rem}.h-4{height:1rem}.w-4{width:1rem}.outline-none{outline:2px solid transparent}",
  ];

  for (const [name, prop] of [
    ["p", "padding"],
    ["px", "padding-inline"],
    ["py", "padding-block"],
    ["m", "margin"],
    ["mt", "margin-top"],
    ["gap", "gap"],
  ] as const) {
    for (const step of SPACING) {
      out.push(`.${name}-${step}{${prop}:${step / 4}rem}`);
    }
  }

  for (const [index, color] of CSS_COLORS.entries()) {
    out.push(
      `.text-c${index}{color:${color}}.bg-c${index}{background-color:${color}}.border-c${index}{border-color:${color}}.hover\\:bg-c${index}:hover{background-color:${color}}.focus-visible\\:ring-c${index}:focus-visible{box-shadow:0 0 0 2px ${color}}@media (prefers-color-scheme:dark){.dark\\:text-c${index}{color:${color}}}@media (min-width:768px){.md\\:p-${index}{padding:${index}px}}`
    );
  }

  return out.join("");
};

const tailwind = (): string =>
  `<main class="grid gap-4 p-8">${repeat(
    600,
    (i) =>
      `<div class="rounded-lg border border-c4 bg-c5 text-c0 shadow-sm p-6 md:p-${i % 12}"><div class="flex items-center justify-between gap-2"><h3 class="font-semibold text-sm text-c${i % 3} truncate">Project ${i}</h3><span class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium bg-c${6 + (i % 6)} text-c5">Live</span></div><p class="text-sm text-c${2 + (i % 2)} mt-2">Updated ${i} minutes ago by the team</p><div class="flex gap-2 mt-4"><button class="inline-flex items-center justify-between rounded-md text-sm font-medium transition-colors h-9 px-4 py-2 bg-c0 text-c5 hover:bg-c1 focus-visible:ring-c6 outline-none">Open</button><button class="inline-flex items-center rounded-md text-sm font-medium h-9 px-3 border border-c4 hover:bg-c5 outline-none"><svg class="h-4 w-4" viewBox="0 0 16 16" aria-hidden="true"><path d="M0 0h16v16z"/></svg><span class="sr-only">More</span></button><a class="text-sm text-c6 hover:bg-c5 px-2 py-1 rounded-md" href="#t${i}">Details</a><input class="h-9 w-full rounded-md border border-c4 px-3 text-sm" placeholder="Filter" aria-label="Filter ${i}"></div></div>`
  )}</main>`;

const SYNTHETIC: Record<string, () => string> = {
  deep: () => doc("Deep", ".d0{padding-left:1px}", deep()),
  forms: () =>
    doc(
      "Forms",
      "input,select,textarea{margin:2px;border:1px solid #9ca3af}",
      forms()
    ),
  images: () => doc("Images", "figure{display:inline-block}", images()),
  "mixed-10k": () => doc("Mixed 10k", sheet(2000), mixed(10_000)),
  "mixed-50k": () => doc("Mixed 50k", sheet(2000), mixed(50_000)),
  shadow: () => doc("Shadow", "x-card{display:block}", shadow()),
  table: () => doc("Table", TABLE_CSS, table()),
  tailwind: () => doc("Tailwind", tailwindCss(), tailwind()),
};

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

const bundleOf = async (dir: string, minify: boolean): Promise<string> => {
  const entry = `import { createPomitka } from ${JSON.stringify(path.join(dir, "instance.ts"))};\nimport { RULES } from ${JSON.stringify(path.join(dir, "rules/index.ts"))};\nglobalThis.__bench = { createPomitka, RULES };\n`;
  const bundle = await rolldown({
    input: "bench-entry",
    logLevel: "warn",
    platform: "browser",
    plugins: [
      {
        load: (id) => (id === "bench-entry" ? entry : null),
        name: "bench-entry",
        resolveId: (id) => (id === "bench-entry" ? id : null),
      },
    ],
    transform: {
      define: {
        "import.meta.hot": "undefined",
        "process.env.NODE_ENV": JSON.stringify("production"),
      },
    },
  });
  const { output } = await bundle.generate({ format: "iife", minify });

  await bundle.close();

  return output[0].code;
};

const pageNames = (): string[] => {
  const real =
    PAGES_DIR === ""
      ? []
      : readdirSync(PAGES_DIR)
          .filter((name) => name.endsWith(".html"))
          .map((name) => `real/${name.slice(0, -5)}`);
  const all = [
    ...real,
    ...Object.keys(SYNTHETIC).map((name) => `synth/${name}`),
  ];

  return ONLY.length > 0
    ? all.filter((name) => ONLY.some((only) => name.endsWith(only)))
    : all;
};

const serve = (bundles: Map<string, string>): Server => {
  const synthetic = new Map<string, string>();

  return createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean);

    try {
      if (parts[0] === "__bench") {
        response.setHeader("content-type", "text/javascript");
        response.end(bundles.get(parts[1]?.replace(/\.js$/u, "") ?? "") ?? "");

        return;
      }

      if (parts.at(-1) === "pix.png") {
        response.setHeader("content-type", "image/png");
        response.end(PIXEL);

        return;
      }

      if (parts[0] === "synth") {
        const name = (parts[1] ?? "").replace(/\.html$/u, "");
        const html = synthetic.get(name) ?? SYNTHETIC[name]?.() ?? "";

        synthetic.set(name, html);
        response.setHeader("content-type", "text/html; charset=utf-8");
        response.end(html);

        return;
      }

      if (parts[0] === "real") {
        const file = path.join(PAGES_DIR, ...parts.slice(1));

        if (!file.startsWith(PAGES_DIR)) {
          response.statusCode = 404;
          response.end();

          return;
        }

        response.setHeader(
          "content-type",
          file.endsWith(".css") ? "text/css" : "text/html; charset=utf-8"
        );

        response.end(readFileSync(file));

        return;
      }
    } catch {
      response.statusCode = 404;
    }

    response.statusCode = 404;
    response.end();
  }).listen(PORT, "127.0.0.1");
};

const instrument = (wrapped: readonly (readonly [string, string])[]): void => {
  const counts: Record<string, number> = {};
  const scope = globalThis as unknown as Record<
    string,
    { prototype: Record<string, unknown> } | undefined
  >;

  for (const [owner, method] of wrapped) {
    const proto =
      owner === "window"
        ? (globalThis as unknown as Record<string, unknown>)
        : scope[owner]?.prototype;
    const original = proto?.[method];

    if (proto && typeof original === "function") {
      const key = `${owner}.${method}`;

      counts[key] = 0;

      proto[method] = function counted(this: unknown, ...args: unknown[]) {
        counts[key] = (counts[key] ?? 0) + 1;

        return Reflect.apply(original, this, args) as unknown;
      };
    }
  }

  Object.assign(globalThis, { __counts: counts });
};

const measure = async ({
  level,
  mode,
  firstOnly,
  profilePhase,
}: {
  level: string;
  mode: string;
  firstOnly: boolean;
  profilePhase: string;
}): Promise<{
  elements: number;
  issues: number;
  digest: string;
  walls: Record<string, number>;
  rules: Record<string, number>;
  counts: Record<string, number>;
  probe: string;
}> => {
  const scope = globalThis as unknown as {
    __bench: Bench;
    __counts?: Record<string, number>;
  };
  const { createPomitka, RULES } = scope.__bench;
  const spent: Record<string, number> = {};

  const timed =
    (id: string, run: (...args: unknown[]) => unknown) =>
    (...args: unknown[]): unknown => {
      const started = performance.now();

      try {
        return run(...args);
      } finally {
        const took = performance.now() - started;

        spent[id] = (spent[id] ?? 0) + took;
        spent[`max ${id}`] = Math.max(spent[`max ${id}`] ?? 0, took);
      }
    };

  const timedSteps =
    (id: string, steps: (...args: unknown[]) => Iterator<unknown>) =>
    (...args: unknown[]): Iterator<unknown> => {
      const started = performance.now();
      const iterator = steps(...args);

      spent[id] = (spent[id] ?? 0) + performance.now() - started;

      return {
        next: () => {
          const at = performance.now();

          try {
            return iterator.next();
          } finally {
            const took = performance.now() - at;

            spent[id] = (spent[id] ?? 0) + took;
            spent[`max ${id}`] = Math.max(spent[`max ${id}`] ?? 0, took);
          }
        },
        [Symbol.iterator]() {
          return this;
        },
      } as Iterator<unknown>;
    };

  const rules =
    mode === "rules"
      ? RULES.map((rule) => {
          const meta = rule.meta as { id: string };
          const copy: Record<string, unknown> = { ...rule };

          for (const key of ["check", "confirm"]) {
            if (typeof rule[key] === "function") {
              copy[key] = timed(meta.id, rule[key] as () => unknown);
            }
          }

          if (typeof rule.steps === "function") {
            copy.steps = timedSteps(
              meta.id,
              rule.steps as () => Iterator<unknown>
            );
          }

          return copy;
        })
      : RULES;

  const walls: Record<string, number> = {};
  const counts: Record<string, number> = {};
  const phased: Record<string, number> = {};
  const reports: string[] = [];

  const snapshot = (phase: string): void => {
    const live = scope.__counts ?? {};

    for (const [key, value] of Object.entries(live)) {
      counts[`${phase}:${key}`] = value;
      live[key] = 0;
    }
  };

  const phase = async (
    name: string,
    act: () => void,
    after = 0
  ): Promise<void> => {
    snapshot(`${name}-pre`);

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    performance.mark(`bench:${name}:start`);

    if (profilePhase === name) {
      console.profile(name);
    }

    const started = performance.now();

    act();

    if (after > 0) {
      await new Promise((resolve) => {
        setTimeout(resolve, after);
      });
    }

    await instance.settled(300_000);
    walls[name] = performance.now() - started;

    if (profilePhase === name) {
      console.profileEnd(name);
    }

    performance.mark(`bench:${name}:end`);
    snapshot(name);

    for (const [id, ms] of Object.entries(spent)) {
      phased[`${name} ${id}`] = ms;
      spent[id] = 0;
    }

    if (name !== "first") {
      reports.push(`${name}:${JSON.stringify(instance.json())}`);
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
  };

  let instance: ReturnType<Bench["createPomitka"]> = {
    destroy: () => {
      performance.now();
    },
    json: () => [],
    settled: async () => await Promise.resolve(true),
  };

  await phase("first", () => {
    instance = createPomitka({ id: "bench", level, rules });
  });

  const jsonStarted = performance.now();
  const issues = instance.json();

  walls.json = performance.now() - jsonStarted;

  const digest = () => [JSON.stringify(issues), ...reports].join("\n");

  if (firstOnly) {
    instance.destroy();

    return {
      counts,
      digest: digest(),
      elements: document.querySelectorAll("*").length,
      probe: JSON.stringify(
        (globalThis as { __probe?: unknown }).__probe ?? null
      ),
      issues: issues.length,
      rules: phased,
      walls,
    };
  }

  const all = [...document.body.querySelectorAll("*")];
  const middle = all[Math.floor(all.length / 2)];

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    (node) =>
      (node.textContent ?? "").trim().length > 3
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP
  );
  const texts: Node[] = [];

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    texts.push(node);
  }

  const target = texts[Math.floor(texts.length / 2)];

  await phase("text", () => {
    if (target) {
      target.textContent = `${target.textContent ?? ""} changed`;
    }
  });

  const attrTarget = all[Math.floor(all.length / 3)];

  await phase("attr", () => {
    attrTarget?.setAttribute("title", "bench title");
  });

  const classTarget = all[Math.floor((all.length * 2) / 3)];

  await phase("class", () => {
    classTarget?.classList.toggle("bench-class");
  });

  await phase("insert", () => {
    const box = document.createElement("div");

    box.innerHTML = Array.from(
      { length: 40 },
      (_, i) =>
        `<section><a href="#n${i}">New link ${i}</a><button>Act ${i}</button><img src="/pix.png" alt="n${i}" width="8" height="8"></section>`
    ).join("");

    (middle?.parentElement ?? document.body).insertBefore(box, middle ?? null);
  });

  await phase("restyle", () => {
    document.body.classList.toggle("bench-toggle");
  });

  await phase(
    "scroll",
    () => {
      window.scrollBy(0, Math.max(2000, document.body.scrollHeight / 2));
    },
    300
  );

  const clock = document.createElement("p");

  clock.textContent = "00:00:00.0";
  document.body.prepend(clock);

  await phase("clockstart", () => {
    performance.now();
  });

  let ticks = 0;

  await phase(
    "clock",
    () => {
      const timer = setInterval(() => {
        ticks += 1;
        clock.textContent = `00:00:${String(ticks).padStart(4, "0")}`;

        if (ticks >= 50) {
          clearInterval(timer);
        }
      }, 100);
    },
    5000
  );

  instance.destroy();

  return {
    counts,
    digest: digest(),
    elements: document.querySelectorAll("*").length,
    issues: issues.length,
    probe: JSON.stringify(
      (globalThis as { __probe?: unknown }).__probe ?? null
    ),
    rules: phased,
    walls,
  };
};

const traceOf = async (
  cdp: CDPSession,
  work: () => Promise<void>
): Promise<TraceEvent[]> => {
  const events: TraceEvent[] = [];

  cdp.on("Tracing.dataCollected", ({ value }) => {
    events.push(...(value as unknown as TraceEvent[]));
  });

  await cdp.send("Tracing.start", {
    categories: "toplevel,blink.user_timing,__metadata",
    transferMode: "ReportEvents",
  });

  await work();

  const done = new Promise<void>((resolve) => {
    cdp.once("Tracing.tracingComplete", () => {
      resolve();
    });
  });

  await cdp.send("Tracing.end");
  await done;

  return events;
};

const phasesOf = (
  events: readonly TraceEvent[],
  walls: Record<string, number>
): Record<string, Phase> => {
  const marks = events.filter((event) => event.name.startsWith("bench:"));
  const [main] = marks;
  const result: Record<string, Phase> = {};

  if (!main) {
    return result;
  }

  const tasks = events
    .filter(
      (event) =>
        event.pid === main.pid &&
        event.tid === main.tid &&
        event.ph === "X" &&
        event.cat.includes("toplevel")
    )
    .toSorted((a, b) => a.ts - b.ts);
  const top: TraceEvent[] = [];

  for (const task of tasks) {
    const last = top.at(-1);
    const end = task.ts + (task.dur ?? 0);

    if (last && task.ts < last.ts + (last.dur ?? 0)) {
      last.dur = Math.max(last.ts + (last.dur ?? 0), end) - last.ts;
    } else {
      top.push({ ...task });
    }
  }

  for (const name of PHASES) {
    const start = marks.find((mark) => mark.name === `bench:${name}:start`);
    const stop = marks.find((mark) => mark.name === `bench:${name}:end`);

    if (start && stop) {
      const inside = top.filter(
        (task) => task.ts + (task.dur ?? 0) > start.ts && task.ts < stop.ts
      );
      const durations = inside.map(
        (task) =>
          Math.min(task.ts + (task.dur ?? 0), stop.ts) -
          Math.max(task.ts, start.ts)
      );

      result[name] = {
        busy: durations.reduce((sum, value) => sum + value, 0) / 1000,
        longest: Math.max(0, ...durations) / 1000,
        tasks: inside.length,
        wall: walls[name] ?? 0,
      };
    }
  }

  return result;
};

const heapOf = async (cdp: CDPSession): Promise<number> => {
  await cdp.send("HeapProfiler.collectGarbage");

  const { usedSize } = (await cdp.send("Runtime.getHeapUsage")) as {
    usedSize: number;
  };

  return usedSize;
};

const selfTimes = (profile: Profile): { name: string; ms: number }[] => {
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const totals = new Map<string, number>();

  for (const [index, id] of profile.samples.entries()) {
    const frame = byId.get(id)?.callFrame;
    const name = frame
      ? `${frame.functionName || "(anonymous)"} ${frame.url.split("/").at(-1) ?? ""}:${frame.lineNumber + 1}`
      : "?";

    totals.set(
      name,
      (totals.get(name) ?? 0) + (profile.timeDeltas[index] ?? 0) / 1000
    );
  }

  return [...totals]
    .map(([name, ms]) => ({ ms, name }))
    .toSorted((a, b) => b.ms - a.ms);
};

const runOnce = async (
  browser: Browser,
  name: string,
  label: string
): Promise<Sample> => {
  const context = await browser.newContext({
    viewport: { height: 900, width: 1280 },
  });
  const page: Page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  if (MODE === "count") {
    await page.addInitScript(instrument, WRAPPED);
  }

  await page.goto(`http://127.0.0.1:${PORT}/${name}.html`, {
    waitUntil: "load",
  });

  await page.addScriptTag({ url: `/__bench/${label}.js` });

  if (THROTTLE > 1) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
  }

  const before = await heapOf(cdp);
  const got: {
    result: Awaited<ReturnType<typeof measure>> | null;
    profile: Profile | null;
  } = { profile: null, result: null };

  if (MODE === "profile" && PROFILE_PHASE !== "") {
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 50 });

    cdp.on("Profiler.consoleProfileFinished", ({ profile }) => {
      got.profile = profile as unknown as Profile;
    });
  }

  const events = await traceOf(cdp, async () => {
    if (MODE === "profile" && PROFILE_PHASE === "") {
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.setSamplingInterval", { interval: 100 });
      await cdp.send("Profiler.start");
    }

    got.result = await page.evaluate(measure, {
      firstOnly: FIRST_ONLY,
      level: LEVEL,
      mode: MODE,
      profilePhase: PROFILE_PHASE,
    });

    if (MODE === "profile" && PROFILE_PHASE === "") {
      got.profile = (
        (await cdp.send("Profiler.stop")) as { profile: Profile }
      ).profile;
    }
  });
  const after = await heapOf(cdp);

  await context.close();

  const done = got.result;
  const { profile } = got;

  if (done === null) {
    throw new Error(`no result for ${name}`);
  }

  if (done.probe !== "null" && done.probe !== undefined) {
    process.stderr.write(`probe ${name} ${label} ${done.probe}\n`);
  }

  if (process.env.BENCH_TRACE === "1") {
    writeFileSync(path.join(OUT, "trace.json"), JSON.stringify(events));
  }

  if (profile) {
    const file = path.join(
      OUT,
      `${name.replaceAll("/", "-")}-${label}.cpuprofile`
    );

    writeFileSync(file, JSON.stringify(profile));
    console.log(`\n${name} ${label} self time (ms), profile at ${file}`);

    for (const row of selfTimes(profile).slice(0, 40)) {
      console.log(`${row.ms.toFixed(1).padStart(8)}  ${row.name}`);
    }
  }

  if (DUMP) {
    writeFileSync(
      path.join(OUT, `report-${name.replaceAll("/", "-")}-${label}.txt`),
      done.digest
    );
  }

  return {
    counts: done.counts,
    digest: done.digest
      .split("\n")
      .map(
        (part) =>
          `${part.split(":")[0]?.slice(0, 2) ?? ""}${createHash("sha1").update(part).digest("hex").slice(0, 4)}`
      )
      .join("."),
    elements: done.elements,
    heap: (after - before) / 1024 / 1024,
    issues: done.issues,
    label,
    mode: MODE,
    page: name,
    phases: phasesOf(events, done.walls),
    rules: done.rules,
    walls: done.walls,
  };
};

const median = (values: readonly number[]): number => {
  const sorted = values.toSorted((a, b) => a - b);

  return sorted[Math.floor((sorted.length - 1) / 2)] ?? 0;
};

const fmt = (values: readonly number[]): string =>
  `${median(values).toFixed(0)} [${Math.min(...values).toFixed(0)}-${Math.max(...values).toFixed(0)}]`;

const printRules = (mine: readonly Sample[]): void => {
  const totals = new Map<string, number[]>();

  for (const sample of mine) {
    for (const [id, ms] of Object.entries(sample.rules)) {
      totals.set(id, [...(totals.get(id) ?? []), ms]);
    }
  }

  const ranked = [...totals]
    .filter(([id]) => !id.startsWith("max "))
    .map(([id, list]) => [id, median(list)] as const)
    .toSorted((a, b) => b[1] - a[1]);
  const sum = ranked.reduce((total, [, ms]) => total + ms, 0);

  console.log(`  rules total ${sum.toFixed(0)} ms`);

  for (const [id, ms] of ranked.slice(0, 25)) {
    const longest = median(totals.get(`max ${id}`) ?? [0]);

    console.log(
      `  ${ms.toFixed(1).padStart(8)}  ${id} (longest call ${longest.toFixed(1)})`
    );
  }
};

const summarize = (samples: readonly Sample[]): void => {
  for (const name of new Set(samples.map((sample) => sample.page))) {
    const own = samples.filter((sample) => sample.page === name);
    const [first] = own;

    console.log(
      `\n## ${name} (${first?.elements ?? 0} elements, ${first?.issues ?? 0} issues, throttle ${THROTTLE}x, ${LEVEL})`
    );

    const digests = new Set(own.map((sample) => sample.digest));

    if (digests.size > 1) {
      console.log(
        `!! reports differ between runs/sources (${digests.size}): ${own.map((sample) => `${sample.label}:${sample.digest}`).join(" ")}`
      );
    }

    for (const [label] of SOURCES) {
      const mine = own.filter((sample) => sample.label === label);

      if (mine.length === 0) {
        continue;
      }

      const cells = PHASES.map((phase) => {
        const list = mine.flatMap((sample) =>
          sample.phases[phase] ? [sample.phases[phase]] : []
        );

        return `${phase}: wall ${fmt(list.map((item) => item.wall))} busy ${fmt(list.map((item) => item.busy))} longest ${fmt(list.map((item) => item.longest))}`;
      });

      const json = mine.map((sample) => sample.walls.json ?? 0);

      console.log(
        `${label.padEnd(8)} heap +${median(mine.map((sample) => sample.heap)).toFixed(1)} MB json ${fmt(json)} ms\n  ${cells.join("\n  ")}`
      );

      if (MODE === "count") {
        const keys = Object.keys(mine[0]?.counts ?? {}).filter(
          (key) => !key.includes("-pre:") && (mine[0]?.counts[key] ?? 0) > 0
        );

        for (const key of keys) {
          console.log(`  ${key} ${mine[0]?.counts[key] ?? 0}`);
        }
      }

      if (MODE === "rules") {
        printRules(mine);
      }
    }
  }
};

const main = async (): Promise<void> => {
  mkdirSync(OUT, { recursive: true });

  const bundles = new Map<string, string>();

  for (const [label, dir] of SOURCES) {
    bundles.set(label, await bundleOf(dir, MODE !== "profile"));

    if (MODE === "profile") {
      writeFileSync(path.join(OUT, `${label}.js`), bundles.get(label) ?? "");
    }
  }

  const server = serve(bundles);
  const browser = await chromium.launch({
    args: ["--enable-precise-memory-info", "--js-flags=--expose-gc"],
    channel: "chromium",
  });
  const samples: Sample[] = [];

  try {
    for (const name of pageNames()) {
      for (let run = 0; run < RUNS; run += 1) {
        const order = run % 2 === 0 ? SOURCES : SOURCES.toReversed();

        for (const [label] of order) {
          const sample = await runOnce(browser, name, label);

          samples.push(sample);

          process.stderr.write(
            `${name} ${label} run ${run} first ${sample.phases.first?.wall.toFixed(0) ?? "?"} ms\n`
          );
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  writeFileSync(
    path.join(OUT, `bench-${MODE}-${THROTTLE}x-${LEVEL}.json`),
    JSON.stringify(samples, null, 1)
  );

  summarize(samples);
};

await main();
