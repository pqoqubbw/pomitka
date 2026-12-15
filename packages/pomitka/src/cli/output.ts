import { once } from "node:events";
import type { Readable, Writable } from "node:stream";
import { promisify } from "node:util";

import type { Failure } from "./failure";
import type { Mode } from "./mode";

type Style = (text: string) => string;

type Paint = {
  bold: Style;
  faint: Style;
  red: Style;
  green: Style;
  yellow: Style;
  cyan: Style;
};

type Glyphs = {
  ok: string;
  warn: string;
  fail: string;
  review: string;
  improve: string;
  more: string;
};

type Input = Readable & {
  isTTY?: boolean;
  setRawMode?: (raw: boolean) => unknown;
};

type Streams = { stdout: Writable; stderr: Writable; stdin?: Input };

type Answer = "yes" | "no" | "cancel";

type Output = {
  ask: (question: string) => Promise<Answer>;
  mode: Mode;
  paint: Paint;
  glyphs: Glyphs;
  out: (text: string) => void;
  note: (text: string) => void;
  warn: (text: string) => void;
  fail: (failure: Failure) => void;
  next: (command: string) => void;
  debug: (text: string) => void;
  hide: (values: readonly string[]) => void;
  progress: (text: string, plain?: string) => void;
  stop: () => void;
  flush: () => Promise<void>;
};

const SPIN_MS = 80;

const UNICODE: Glyphs = {
  fail: "✗",
  improve: "◇",
  more: "…",
  ok: "✓",
  review: "?",
  warn: "!",
};

const ASCII: Glyphs = {
  fail: "x",
  improve: "*",
  more: "...",
  ok: "+",
  review: "?",
  warn: "!",
};

const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

const ASCII_FRAMES = ["-", "\\", "|", "/"];

const CLEAR_LINE = "\r\u001B[2K";

const sgr =
  (on: number, off: number): Style =>
  (text) =>
    text === "" ? text : `\u001B[${on}m${text}\u001B[${off}m`;

const plainStyle: Style = (text) => text;

const paintOf = (color: boolean): Paint =>
  color
    ? {
        bold: sgr(1, 22),
        cyan: sgr(36, 39),
        faint: sgr(2, 22),
        green: sgr(32, 39),
        red: sgr(31, 39),
        yellow: sgr(33, 39),
      }
    : {
        bold: plainStyle,
        cyan: plainStyle,
        faint: plainStyle,
        green: plainStyle,
        red: plainStyle,
        yellow: plainStyle,
      };

const isPipeClosed = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "EPIPE";

const drain = async (stream: Writable): Promise<void> => {
  if (stream.destroyed || stream.writableEnded) {
    return;
  }

  await promisify((done: (error?: Error | null) => void) => {
    stream.write("", done);
  })().catch(() => null);
};

const CANCEL_KEY = "\u0003";

const ECHO: Record<Answer, string> = { cancel: "", no: "n", yes: "y" };

const NO_KEYS = new Set(["n", "\r", "\n", "\u0004", "\u001B"]);

const answerOf = (key: string): Answer | null => {
  const first = key.slice(0, 1).toLowerCase();

  if (first === CANCEL_KEY) {
    return "cancel";
  }

  if (first === "y") {
    return "yes";
  }

  return NO_KEYS.has(first) ? "no" : null;
};

const readKey = async (stdin: Input): Promise<Answer> => {
  const [chunk] = await Promise.race([
    once(stdin, "data"),
    once(stdin, "end").then(() => ["\u0004"]),
  ]);

  return answerOf(String(chunk)) ?? (await readKey(stdin));
};

const errorJson = (failure: Failure): string =>
  JSON.stringify({
    error: {
      message: failure.headline,
      reason: failure.reason,
      ...(failure.cause === undefined ? {} : { cause: failure.cause }),
      ...(failure.details === undefined || failure.details.length === 0
        ? {}
        : { details: failure.details }),
      ...(failure.ask === undefined ? {} : { ask: failure.ask }),
      ...(failure.next === undefined ? {} : { next: failure.next }),
    },
  });

const createOutput = (
  mode: Mode,
  streams: Streams,
  onClosed: () => void
): Output => {
  const paint = paintOf(mode.color.stdout);
  const ink = paintOf(mode.color.stderr);
  const glyphs = mode.ascii ? ASCII : UNICODE;
  const frames = mode.ascii ? ASCII_FRAMES : FRAMES;
  const spinner: {
    text: string;
    frame: number;
    timer: ReturnType<typeof setInterval> | null;
  } = { frame: 0, text: "", timer: null };

  streams.stdout.on("error", (error: unknown) => {
    if (isPipeClosed(error)) {
      onClosed();
    }
  });

  streams.stderr.on("error", () => {
    if (spinner.timer !== null) {
      clearInterval(spinner.timer);
      spinner.timer = null;
    }
  });

  const secrets: string[] = [];

  const scrub = (text: string): string => {
    let result = text;

    for (const secret of secrets) {
      result = result.replaceAll(secret, "[hidden]");
    }

    return result;
  };

  const draw = (): void => {
    const frame = frames[spinner.frame % frames.length] ?? "";

    spinner.frame += 1;

    streams.stderr.write(
      `${CLEAR_LINE}${ink.cyan(frame)} ${scrub(spinner.text)}`
    );
  };

  const stop = (): void => {
    if (spinner.timer === null) {
      return;
    }

    clearInterval(spinner.timer);
    spinner.timer = null;
    streams.stderr.write(CLEAR_LINE);
  };

  const line = (text: string): void => {
    stop();
    streams.stderr.write(`${scrub(text)}\n`);
  };

  const ask = async (question: string): Promise<Answer> => {
    const { stdin } = streams;

    stop();
    streams.stderr.write(`${question} `);

    if (stdin === undefined || stdin.isTTY !== true) {
      streams.stderr.write("\n");

      return "no";
    }

    stdin.setRawMode?.(true);
    stdin.resume();

    try {
      const answer = await readKey(stdin);

      streams.stderr.write(`${ECHO[answer]}\n`);

      return answer;
    } finally {
      stdin.setRawMode?.(false);
      stdin.pause();
    }
  };

  return {
    ask,
    debug: (text) => {
      if (mode.debug) {
        line(
          text
            .split("\n")
            .map((part) => ink.faint(`debug ${part}`))
            .join("\n")
        );
      }
    },
    fail: (failure) => {
      if (mode.format === "json") {
        line(errorJson(failure));
      } else {
        line(
          [
            `${ink.red(glyphs.fail)} ${failure.headline}`,
            ...(failure.details ?? []).map((detail) => `  ${detail}`),
            ...(failure.ask === undefined
              ? []
              : [`ask the user: ${failure.ask}`]),
            ...(failure.next === undefined
              ? []
              : [`next: ${ink.cyan(failure.next)}`]),
          ].join("\n")
        );
      }

      if (failure.debug !== undefined && mode.debug) {
        line(ink.faint(`debug ${failure.debug}`));
      }
    },
    flush: async () => {
      stop();
      await drain(streams.stdout);
      await drain(streams.stderr);
    },
    glyphs,
    hide: (values) => {
      for (const value of values) {
        if (value !== "") {
          secrets.push(value, JSON.stringify(value).slice(1, -1));
        }
      }

      secrets.sort((a, b) => b.length - a.length);
    },
    mode,
    next: (command) => {
      if (mode.format === "text") {
        line(`next: ${ink.cyan(command)}`);
      }
    },
    note: line,
    out: (text) => {
      stop();
      streams.stdout.write(scrub(text));
    },
    paint,
    progress: (text, plain) => {
      if (mode.animate) {
        spinner.text = text;

        if (spinner.timer === null) {
          draw();
          spinner.timer = setInterval(draw, SPIN_MS);
          spinner.timer.unref();
        }
      } else if (plain !== undefined) {
        line(plain);
      }
    },
    stop,
    warn: (text) => {
      line(`${ink.yellow(glyphs.warn)} ${text}`);
    },
  };
};

export type { Glyphs, Output, Paint };
export { createOutput, paintOf };
