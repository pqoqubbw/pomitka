type Slots<K extends object, V> = Pick<WeakMap<K, V>, "delete" | "get" | "set">;

const LOG: { now: (() => void)[] | null } = { now: null };

const noteOld = <K extends object, V>(slots: Slots<K, V>, key: K): void => {
  if (LOG.now === null) {
    return;
  }

  const before = slots.get(key);

  LOG.now.push(() => {
    if (before === undefined) {
      slots.delete(key);
    } else {
      slots.set(key, before);
    }
  });
};

const keepIn = <K extends object, V>(
  slots: Slots<K, V>,
  key: K,
  value: V
): void => {
  noteOld(slots, key);
  slots.set(key, value);
};

const dropFrom = <K extends object, V>(slots: Slots<K, V>, key: K): void => {
  noteOld(slots, key);
  slots.delete(key);
};

const undoable = <T>(run: () => T): { undo: () => void; value: T } => {
  const outer = LOG.now;
  const log: (() => void)[] = [];

  LOG.now = log;

  try {
    const value = run();

    return {
      undo: () => {
        for (const step of log.toReversed()) {
          step();
        }
      },
      value,
    };
  } finally {
    LOG.now = outer;
    outer?.push(...log);
  }
};

export { dropFrom, keepIn, undoable };
