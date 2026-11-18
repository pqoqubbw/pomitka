type Entry = {
  id: string;
  version: string;
  destroy: () => void;
};

type Registry = {
  readonly shape: 1;
  readonly entries: Map<string, Entry>;
  readonly counter: { next: number };
};

const KEY = Symbol.for("pomitka.registry/1");

const SCOPE: typeof globalThis & { [KEY]?: Registry } = globalThis;

const isRegistry = (value: unknown): value is Registry =>
  typeof value === "object" &&
  value !== null &&
  "shape" in value &&
  value.shape === 1 &&
  "entries" in value &&
  value.entries instanceof Map &&
  "counter" in value &&
  typeof value.counter === "object";

const registry = (): Registry => {
  const current: unknown = SCOPE[KEY];

  if (isRegistry(current)) {
    return current;
  }

  const created: Registry = Object.freeze({
    counter: { next: 1 },
    entries: new Map<string, Entry>(),
    shape: 1,
  });

  Object.defineProperty(SCOPE, KEY, {
    configurable: true,
    enumerable: false,
    value: created,
    writable: false,
  });

  return created;
};

const claim = (entry: Entry): void => {
  const { entries } = registry();
  const previous = entries.get(entry.id);

  if (previous && previous !== entry) {
    entries.delete(entry.id);
    previous.destroy();
  }

  entries.set(entry.id, entry);
};

const release = (entry: Entry): void => {
  const { entries } = registry();

  if (entries.get(entry.id) === entry) {
    entries.delete(entry.id);
  }
};

const live = (): readonly Entry[] => [...registry().entries.values()];

const anonymousId = (): string => {
  const { counter, entries } = registry();
  let id = `pomitka-${counter.next}`;

  while (entries.has(id)) {
    counter.next += 1;
    id = `pomitka-${counter.next}`;
  }

  counter.next += 1;

  return id;
};

export type { Entry };
export { anonymousId, claim, live, release };
