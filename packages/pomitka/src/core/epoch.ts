const state: { holds: number; store: Map<string, unknown> | null } = {
  holds: 0,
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

export { dropEpoch, epochMemo, holdEpoch, inEpoch, indexIn, releaseEpoch };
