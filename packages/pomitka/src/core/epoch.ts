import { microtask } from "./native";

const state: {
  holds: number;
  slice: Map<string, Map<object, unknown>>;
  store: Map<string, unknown> | null;
} = {
  holds: 0,
  slice: new Map(),
  store: null,
};

const holdEpoch = (): void => {
  state.holds += 1;
  state.store ??= new Map();
};

const releaseEpoch = (): void => {
  state.holds = Math.max(0, state.holds - 1);

  if (state.holds === 0) {
    state.store = null;
  }
};

const dropEpoch = (): void => {
  state.slice.clear();

  if (state.store) {
    state.store = new Map();
  }
};

const inEpoch = (): boolean => state.store !== null;

const epochMemo = <T>(key: string, create: () => T): T => {
  const { store } = state;

  if (!store) {
    return create();
  }

  if (store.has(key)) {
    return store.get(key) as T;
  }

  const value = create();

  store.set(key, value);

  return value;
};

let lane = "";

const laneNow = (): string => lane;

const inLane = <T>(name: string, run: () => T): T => {
  const before = lane;

  lane = name;

  try {
    return run();
  } finally {
    lane = before;
  }
};

const indexIn = <V>(key: string, owner: object, build: () => V): V => {
  const map = epochMemo(key, () => new Map<object, V>());
  const known = map.get(owner);

  if (known !== undefined) {
    return known;
  }

  const value = build();

  map.set(owner, value);

  return value;
};

const sliceIn = <V>(name: string, owner: object, build: () => V): V => {
  if (!inEpoch()) {
    return build();
  }

  if (state.slice.size === 0) {
    microtask(() => {
      state.slice.clear();
    });
  }

  const key = lane + name;
  const map = state.slice.get(key) ?? new Map<object, unknown>();

  state.slice.set(key, map);

  const known = map.get(owner);

  if (known !== undefined) {
    return known as V;
  }

  const value = build();

  map.set(owner, value);

  return value;
};

export {
  dropEpoch,
  inLane,
  laneNow,
  epochMemo,
  holdEpoch,
  inEpoch,
  indexIn,
  releaseEpoch,
  sliceIn,
};
