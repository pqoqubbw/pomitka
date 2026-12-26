import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import type { Page } from "playwright";
import { PNG } from "pngjs";
import { createServer } from "vite";

type Lens = {
  pomitka?:
    | {
        settled: (ms: number) => Promise<boolean>;
        report: () => {
          issues: { rule: string; tier: string; selector: string }[];
        };
      }
    | undefined;
};

type Shot = {
  name: string;
  query: string;
  scroll: number;
};

type Result = {
  name: string;
  pixels: number;
  issues: boolean;
  stretch: string;
};

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PLAYGROUND = path.join(ROOT, "apps/playground");
const GOLDEN = path.join(PLAYGROUND, "visual");
const OUT = path.join(ROOT, ".visual");
const PORT = 4590;
const SETTLE_MS = 15_000;
const QUIET_MS = 600;
const SCROLL_MS = 800;

const SHOTS: Shot[] = [
  { name: "aa-top", query: "", scroll: 0 },
  { name: "aaa-top", query: "?level=aaa", scroll: 0 },
  { name: "aa-scrolled", query: "", scroll: 1400 },
];

const UPDATE = process.argv.includes("--update");

const settle = async (page: Page): Promise<void> => {
  await page.evaluate(
    async (ms) => await (globalThis as Lens).pomitka?.settled(ms),
    SETTLE_MS
  );
};

const issuesOf = async (page: Page): Promise<string> => {
  const list = await page.evaluate(
    () =>
      (globalThis as Lens).pomitka
        ?.report()
        .issues.map((issue) =>
          [issue.rule, issue.tier, issue.selector].join(" ")
        )
        .toSorted() ?? []
  );

  return `${list.join("\n")}\n`;
};

const stretchOf = async (page: Page): Promise<string> =>
  await page.evaluate(() => {
    const root = document.documentElement;
    const own = [
      ...document.querySelectorAll<HTMLElement>(
        "pomitka-root, pomitka-page, pomitka-fixed"
      ),
    ];
    const sizeOf = (): string => `${root.scrollWidth}x${root.scrollHeight}`;
    const seen = sizeOf();

    for (const el of own) {
      el.style.setProperty("display", "none", "important");
    }

    const alone = sizeOf();

    return seen === alone ? "" : `${alone} became ${seen}`;
  });

const capture = async (
  page: Page,
  shot: Shot
): Promise<[Buffer, string, string]> => {
  await page.goto(`http://localhost:${PORT}/${shot.query}`);
  await page.waitForFunction(() => (globalThis as Lens).pomitka !== undefined);
  await settle(page);

  if (shot.scroll > 0) {
    await page.mouse.wheel(0, shot.scroll);
    await page.waitForTimeout(SCROLL_MS);
    await settle(page);
  }

  await page.waitForTimeout(QUIET_MS);

  return [await page.screenshot(), await issuesOf(page), await stretchOf(page)];
};

const differing = (a: Buffer, b: Buffer): number => {
  const left = PNG.sync.read(a);
  const right = PNG.sync.read(b);

  if (left.width !== right.width || left.height !== right.height) {
    return Number.POSITIVE_INFINITY;
  }

  let count = 0;

  for (let i = 0; i < left.data.length; i += 4) {
    if (
      left.data[i] !== right.data[i] ||
      left.data[i + 1] !== right.data[i + 1] ||
      left.data[i + 2] !== right.data[i + 2] ||
      left.data[i + 3] !== right.data[i + 3]
    ) {
      count += 1;
    }
  }

  return count;
};

const compare = (
  shot: Shot,
  png: Buffer,
  issues: string
): Omit<Result, "stretch"> => {
  const pngPath = path.join(GOLDEN, `${shot.name}.png`);
  const txtPath = path.join(GOLDEN, `${shot.name}.txt`);

  if (UPDATE || !existsSync(pngPath)) {
    writeFileSync(pngPath, png);
    writeFileSync(txtPath, issues);

    return { issues: true, name: shot.name, pixels: 0 };
  }

  writeFileSync(path.join(OUT, `${shot.name}.png`), png);
  writeFileSync(path.join(OUT, `${shot.name}.txt`), issues);

  return {
    issues: readFileSync(txtPath, "utf-8") === issues,
    name: shot.name,
    pixels: differing(readFileSync(pngPath), png),
  };
};

const main = async (): Promise<number> => {
  mkdirSync(GOLDEN, { recursive: true });
  mkdirSync(OUT, { recursive: true });

  const server = await createServer({
    configFile: path.join(PLAYGROUND, "vite.config.ts"),
    logLevel: "silent",
    root: PLAYGROUND,
    server: { port: PORT, strictPort: true },
  });

  await server.listen();

  const browser = await chromium.launch({
    args: ["--use-mock-keychain", "--password-store=basic"],
  });

  const results: Result[] = [];

  try {
    for (const shot of SHOTS) {
      const page = await browser.newPage({
        deviceScaleFactor: 2,
        viewport: { height: 900, width: 1280 },
      });

      await page.addInitScript(() => {
        localStorage.setItem("pomitka:theme", "light");
      });

      const [png, issues, stretch] = await capture(page, shot);

      results.push({ ...compare(shot, png, issues), stretch });
      await page.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  for (const result of results) {
    console.log(
      `${result.name}: ${result.pixels} px differ, issues ${result.issues ? "same" : "DIFFER"}, page size ${result.stretch === "" ? "same" : `DIFFERS, ${result.stretch}`}`
    );
  }

  return results.every(
    (result) => result.pixels === 0 && result.issues && result.stretch === ""
  )
    ? 0
    : 1;
};

process.exitCode = await main();
