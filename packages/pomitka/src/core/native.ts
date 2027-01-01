const isPromiseClass = (value: unknown): value is PromiseConstructor =>
  typeof value === "function";

const settle = async (value: PromiseLike<number> | number): Promise<number> =>
  await value;

const found: unknown = settle(0).constructor;

const NATIVE_CODE = /\{\s*\[native code\]\s*\}\s*$/u;

const isNative = (value: unknown): boolean =>
  typeof value === "function" &&
  NATIVE_CODE.test(Function.prototype.toString.call(value));

const NATIVE_PROMISE: PromiseConstructor = isPromiseClass(found)
  ? found
  : Promise;

const microtask = (task: () => void): void => {
  void NATIVE_PROMISE.resolve().then(task);
};

const indexed = function* indexed<T>(
  list: Iterable<T>
): Generator<[number, T]> {
  let index = 0;

  for (const item of list) {
    yield [index, item];
    index += 1;
  }
};

const times = <T>(count: number, make: (index: number) => T): T[] => {
  const list: T[] = [];

  for (let index = 0; index < count; index += 1) {
    list.push(make(index));
  }

  return list;
};

export { NATIVE_PROMISE, indexed, isNative, microtask, times };
