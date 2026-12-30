import { DOC } from "./doc";
import { loadFrom } from "./el";
import { holdRechecks } from "./later";
import { NATIVE_PROMISE } from "./native";
import type { Size } from "./picture";
import { servedTwice } from "./pixels";

type Copy = {
  done: boolean;
  image: HTMLImageElement | null;
  late: boolean;
  release: () => void;
  stop: AbortController;
  used: number;
  wakes: Set<() => void>;
};

const COPIES = new Map<string, Copy>();

const LOADS: { active: number; waiting: (() => void)[] } = {
  active: 0,
  waiting: [],
};

const USERS = { count: 0 };

const MAX_LOADS = 16;

const LOAD_MS = 6000;

const GIVE_UP_MS = 30_000;

const OLD_MS = 60_000;

const AS_IMAGE = { type: "image/png" };

const sleep = async (ms: number): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
};

const turn = async (): Promise<void> => {
  if (LOADS.active < MAX_LOADS) {
    LOADS.active += 1;

    return;
  }

  await new NATIVE_PROMISE<void>((resolve) => {
    LOADS.waiting.push(resolve);
  });
};

const endTurn = (): void => {
  const wakeNext = LOADS.waiting.shift();

  if (wakeNext === undefined) {
    LOADS.active -= 1;
  } else {
    wakeNext();
  }
};

const wakeAll = (copy: Copy): void => {
  const { release, wakes } = copy;

  copy.wakes = new Set();
  release();

  for (const wake of wakes) {
    wake();
  }
};

const forgetOld = (): void => {
  const now = performance.now();

  for (const [url, { done, used }] of COPIES) {
    if (done && used + OLD_MS < now) {
      COPIES.delete(url);
    }
  }
};

const linkTo = async (file: Blob): Promise<string> => {
  const reader = new FileReader();

  return await new NATIVE_PROMISE<string>((resolve, reject) => {
    reader.addEventListener("load", () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    });

    reader.addEventListener("error", () => {
      reject(new Error("unreadable"));
    });

    reader.readAsDataURL(file);
  });
};

const imageOf = async (
  bytes: Uint8Array<ArrayBuffer>
): Promise<HTMLImageElement> => {
  const image = DOC.createTag(document, "img");

  loadFrom(image, await linkTo(new Blob([bytes], AS_IMAGE)));
  await image.decode();

  return image;
};

const load = async (
  copy: Copy,
  url: string,
  referrer: string
): Promise<void> => {
  await turn();

  window.setTimeout(() => {
    copy.stop.abort();
  }, GIVE_UP_MS);

  const served = servedTwice(url, referrer, copy.stop.signal).catch(() => null);

  await NATIVE_PROMISE.race([served, sleep(LOAD_MS)]);
  endTurn();

  const bytes = await served;

  if (bytes !== null) {
    copy.image = await imageOf(bytes).catch(() => null);
  }

  copy.done = true;
  wakeAll(copy);
};

const newCopy = (url: string, referrer: string): Copy => {
  const copy: Copy = {
    done: false,
    image: null,
    late: false,
    release: holdRechecks(),
    stop: new AbortController(),
    used: performance.now(),
    wakes: new Set(),
  };

  forgetOld();
  COPIES.set(url, copy);

  window.setTimeout(() => {
    if (!copy.done) {
      copy.late = true;
      wakeAll(copy);
    }
  }, LOAD_MS);

  void load(copy, url, referrer);

  return copy;
};

const copyOf = (
  { referrer, url }: { referrer: string; url: string },
  [wide, tall]: Size,
  wake: (() => void) | undefined
): HTMLImageElement | "sampling" | null => {
  const copy = COPIES.get(url) ?? newCopy(url, referrer);
  const { done, image, late } = copy;

  copy.used = performance.now();

  if (!done) {
    if (wake !== undefined) {
      copy.wakes.add(wake);
    }

    return late ? null : "sampling";
  }

  return image?.naturalWidth === wide && image.naturalHeight === tall
    ? image
    : null;
};

const dropCopies = (): void => {
  for (const copy of COPIES.values()) {
    copy.stop.abort();
    copy.wakes.clear();
    copy.release();
  }

  COPIES.clear();
};

const joinCopies = (): (() => void) => {
  let used = true;

  USERS.count += 1;

  return () => {
    if (used) {
      used = false;
      USERS.count -= 1;
    }

    if (USERS.count === 0) {
      dropCopies();
    }
  };
};

export { copyOf, joinCopies };
