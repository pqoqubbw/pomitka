type Visit = (value: unknown, index: number) => unknown;

type Test = (value: unknown, index: number) => boolean;

const NATIVE_EACH = Array.prototype.forEach;

const walk = (list: unknown, visit: Visit): void => {
  const each: unknown =
    typeof list === "object" && list !== null
      ? Reflect.get(list, "_each")
      : undefined;
  let index = 0;

  if (typeof each !== "function") {
    throw new TypeError("_each is not a function");
  }

  Reflect.apply(each, list, [
    (value: unknown) => {
      visit(value, index);
      index += 1;
    },
  ]);
};

const collect = function collect(
  this: unknown,
  visit: Visit = (value) => value,
  context?: unknown
): unknown[] {
  const list: unknown[] = [];

  walk(this, (value, index) => list.push(visit.call(context, value, index)));

  return list;
};

const findAll = function findAll(
  this: unknown,
  visit: Test,
  context?: unknown
): unknown[] {
  const list: unknown[] = [];

  walk(this, (value, index) => {
    if (visit.call(context, value, index)) {
      list.push(value);
    }
  });

  return list;
};

const all = function all(
  this: unknown,
  visit: Test,
  context?: unknown
): boolean {
  let result = true;

  walk(this, (value, index) => {
    result &&= visit.call(context, value, index);
  });

  return result;
};

const any = function any(
  this: unknown,
  visit: Test,
  context?: unknown
): boolean {
  let result = false;

  walk(this, (value, index) => {
    result ||= visit.call(context, value, index);
  });

  return result;
};

const detect = function detect(
  this: unknown,
  visit: Test,
  context?: unknown
): unknown {
  let found: unknown;
  let done = false;

  walk(this, (value, index) => {
    if (!done && visit.call(context, value, index)) {
      found = value;
      done = true;
    }
  });

  return found;
};

const toArray = function toArray(this: unknown): unknown[] {
  return collect.call(this);
};

const clone = function clone(this: unknown[]): unknown[] {
  return [...this];
};

const $A = (items: unknown): unknown[] => {
  if (typeof items !== "object" || items === null) {
    return [];
  }

  const own: unknown = Reflect.get(items, "toArray");

  if (typeof own === "function") {
    const list: unknown = Reflect.apply(own, items, []);

    return Array.isArray(list) ? list : [];
  }

  const length: unknown = Reflect.get(items, "length");
  const list: unknown[] = [];

  for (
    let index = 0;
    index < (typeof length === "number" ? length : 0);
    index += 1
  ) {
    list.push(Reflect.get(items, index));
  }

  return list;
};

const bind = function bind(
  this: (...args: unknown[]) => unknown,
  context?: unknown,
  ...bound: unknown[]
): unknown {
  if (bound.length === 0 && context === undefined) {
    return this;
  }

  return (...args: unknown[]): unknown =>
    Reflect.apply(this, context, [...bound, ...args]);
};

const values = (object: object): unknown[] => {
  const list: unknown[] = [];

  for (const key in object) {
    if (key in object) {
      list.push(Reflect.get(object, key));
    }
  }

  return list;
};

const PROTOTYPE_170: readonly [object, string, unknown][] = [
  [Array, "from", $A],
  [Object, "values", values],
  [Array.prototype, "_each", NATIVE_EACH],
  [Array.prototype, "map", collect],
  [Array.prototype, "filter", findAll],
  [Array.prototype, "every", all],
  [Array.prototype, "some", any],
  [Array.prototype, "find", detect],
  [Array.prototype, "entries", toArray],
  [Array.prototype, "toArray", clone],
  [
    String.prototype,
    "startsWith",
    function startsWith(this: string, pattern: string): boolean {
      return this.lastIndexOf(pattern, 0) === 0;
    },
  ],
  [
    String.prototype,
    "endsWith",
    function endsWith(this: string, pattern: string): boolean {
      const at = this.length - pattern.length;

      return at >= 0 && this.indexOf(pattern, at) === at;
    },
  ],
  [Function.prototype, "bind", bind],
  [
    HTMLElement.prototype,
    "remove",
    function remove(this: HTMLElement): HTMLElement {
      const removeChild: unknown = Reflect.get(Node.prototype, "removeChild");

      if (typeof removeChild === "function") {
        Reflect.apply(removeChild, this.parentNode, [this]);
      }

      return this;
    },
  ],
];

const withPrototype = async <T>(work: () => Promise<T>): Promise<T> => {
  const saved = PROTOTYPE_170.map(
    ([target, key]) =>
      [target, key, Reflect.getOwnPropertyDescriptor(target, key)] as const
  );

  for (const [target, key, value] of PROTOTYPE_170) {
    Reflect.set(target, key, value);
  }

  try {
    return await work();
  } finally {
    for (const [target, key, descriptor] of saved) {
      if (descriptor) {
        Reflect.defineProperty(target, key, descriptor);
      } else {
        Reflect.deleteProperty(target, key);
      }
    }
  }
};

export { withPrototype };
