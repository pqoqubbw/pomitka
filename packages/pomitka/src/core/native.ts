const isPromiseClass = (value: unknown): value is PromiseConstructor =>
  typeof value === "function";

const settle = async (value: PromiseLike<number> | number): Promise<number> =>
  await value;

const found: unknown = settle(0).constructor;

const NATIVE_PROMISE: PromiseConstructor = isPromiseClass(found)
  ? found
  : Promise;

const microtask = (task: () => void): void => {
  void NATIVE_PROMISE.resolve().then(task);
};

export { NATIVE_PROMISE, microtask };
