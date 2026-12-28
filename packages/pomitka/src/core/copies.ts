import { holdRechecks } from "./later";
import { NATIVE_PROMISE } from "./native";
import type { Size } from "./picture";
import { servedTwice } from "./pixels";
import { isRead } from "./shades";

type Copy = {
  area: number;
  bitmap: ImageBitmap | null;
  crowded: boolean;
  failed: boolean;
  file: Blob | null;
  release: (() => void) | null;
  used: number;
  wakes: Set<() => void>;
};

const COPIES = new Map<string, Copy>();

const OPEN = new Set<Copy>();

const HOSTS = new Map<string, "fine" | "slow">();

const LOADS: { active: number; waiting: (() => void)[] } = {
  active: 0,
  waiting: [],
};

const USERS = { count: 0 };

const MAX_OPEN_AREA = 50_331_648;

const MAX_FILES = 67_108_864;

const MAX_LOADS = 16;

const MANY = 256;

const LOAD_MS = 8000;

const ROOM_MS = 4000;

const RETRY_MS = 100;

const REST_MS = 500;

const OLD_MS = 60_000;

const sleep = async (ms: number): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
};

const close = (copy: Copy): void => {
  OPEN.delete(copy);
  copy.bitmap?.close();
  copy.bitmap = null;
};

const rested = ({ bitmap, used }: Copy): boolean =>
  bitmap !== null && !isRead(bitmap) && used + REST_MS < performance.now();

const fits = (area: number, open: readonly Copy[]): boolean =>
  open.length === 0 ||
  open.reduce((sum, copy) => sum + copy.area, area) <= MAX_OPEN_AREA;

const roomy = (area: number): boolean =>
  fits(area, [...OPEN]) ||
  fits(
    area,
    [...OPEN].filter((copy) => !rested(copy))
  );

const tookRoom = (copy: Copy): boolean => {
  if (!roomy(copy.area)) {
    return false;
  }

  for (const other of OPEN) {
    if (fits(copy.area, [...OPEN])) {
      break;
    }

    if (rested(other)) {
      close(other);
    }
  }

  OPEN.add(copy);

  return true;
};

const roomFor = async (copy: Copy): Promise<boolean> => {
  const until = performance.now() + ROOM_MS;

  while (copy.release !== null && !tookRoom(copy)) {
    if (performance.now() > until) {
      return false;
    }

    // eslint-disable-next-line no-await-in-loop
    await sleep(RETRY_MS);
  }

  return true;
};

const finish = (copy: Copy, bitmap: ImageBitmap | null): void => {
  const { release, wakes } = copy;

  if (release === null) {
    OPEN.delete(copy);
    bitmap?.close();

    return;
  }

  copy.bitmap = bitmap;
  copy.release = null;
  copy.used = performance.now();
  copy.wakes = new Set();

  if (bitmap === null) {
    OPEN.delete(copy);
  }

  release();

  for (const wake of wakes) {
    wake();
  }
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

const download = async (
  url: string,
  referrer: string
): Promise<Blob | null> => {
  const { origin: host } = new URL(url, location.href);

  if (HOSTS.get(host) === "slow") {
    return null;
  }

  let timer = 0;
  const late = new NATIVE_PROMISE<"late">((resolve) => {
    timer = window.setTimeout(() => {
      resolve("late");
    }, LOAD_MS);
  });
  const bytes = await NATIVE_PROMISE.race([
    servedTwice(url, referrer).catch(() => null),
    late,
  ]);

  clearTimeout(timer);

  if (bytes === "late") {
    HOSTS.set(host, HOSTS.get(host) ?? "slow");

    return null;
  }

  if (bytes === null) {
    return null;
  }

  HOSTS.set(host, "fine");

  return new Blob([bytes]);
};

const forgetOld = (): void => {
  const now = performance.now();

  for (const [url, copy] of COPIES) {
    if (
      copy.bitmap === null &&
      copy.release === null &&
      copy.used + OLD_MS < now
    ) {
      COPIES.delete(url);
    }
  }
};

const kept = (file: Blob): Blob | null => {
  let { size } = file;

  for (const copy of COPIES.values()) {
    size += copy.file?.size ?? 0;
  }

  return size <= MAX_FILES ? file : null;
};

const fileOf = async (
  copy: Copy,
  url: string,
  referrer: string
): Promise<Blob | null> => {
  if (copy.file !== null) {
    return copy.file;
  }

  await turn();

  try {
    const file = copy.release === null ? null : await download(url, referrer);

    if (file !== null) {
      forgetOld();
      copy.file = kept(file);
    }

    return file;
  } finally {
    endTurn();
  }
};

const open = async (
  copy: Copy,
  url: string,
  referrer: string
): Promise<void> => {
  const file = await fileOf(copy, url, referrer);

  if (file === null) {
    copy.failed = true;
    finish(copy, null);

    return;
  }

  if (!(await roomFor(copy))) {
    copy.crowded = true;
    finish(copy, null);

    return;
  }

  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => null);

  copy.failed = bitmap === null;
  finish(copy, bitmap);
};

const newCopy = (url: string, [wide, tall]: Size): Copy => {
  const copy: Copy = {
    area: wide * tall,
    bitmap: null,
    crowded: false,
    failed: false,
    file: null,
    release: null,
    used: performance.now(),
    wakes: new Set(),
  };

  if (COPIES.size >= MANY) {
    forgetOld();
  }

  COPIES.set(url, copy);

  return copy;
};

const copyOf = (
  { referrer, url }: { referrer: string; url: string },
  size: Size,
  wake: (() => void) | undefined
): ImageBitmap | "sampling" | null => {
  const copy = COPIES.get(url) ?? newCopy(url, size);
  const { bitmap } = copy;

  copy.used = performance.now();

  if (bitmap !== null) {
    return bitmap.width === size[0] && bitmap.height === size[1]
      ? bitmap
      : null;
  }

  if (copy.failed) {
    return null;
  }

  if (copy.release === null && copy.crowded && !roomy(copy.area)) {
    return null;
  }

  if (wake !== undefined) {
    copy.wakes.add(wake);
  }

  if (copy.release === null) {
    copy.crowded = false;
    copy.release = holdRechecks();
    void open(copy, url, referrer);
  }

  return "sampling";
};

const dropCopies = (): void => {
  for (const copy of COPIES.values()) {
    copy.release?.();
    copy.release = null;

    if (copy.bitmap !== null && !isRead(copy.bitmap)) {
      copy.bitmap.close();
    }
  }

  COPIES.clear();
  OPEN.clear();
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
