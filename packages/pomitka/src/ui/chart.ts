type ChartEvent = { readonly name: string };

type StateSpec<E extends ChartEvent> = {
  readonly enter?: (event: E | null, from: string) => void;
  readonly exit?: (event: E | null, to: string) => void;
  readonly on?: {
    readonly [K in E["name"]]?: (event: Extract<E, { name: K }>) => void;
  };
  readonly initial?: string;
  readonly children?: Readonly<Record<string, StateSpec<E>>>;
};

type StateNode<E extends ChartEvent> = {
  readonly id: string;
  readonly spec: StateSpec<E>;
  readonly children: Readonly<Record<string, StateNode<E>>>;
  current: StateNode<E> | null;
  active: boolean;
};

type Chart<E extends ChartEvent> = {
  readonly send: (event: E) => void;
  readonly to: (path: string, event?: E | null) => void;
  readonly isIn: (path: string) => boolean;
  readonly path: () => string;
};

const ROOT = "root";
const START = "initial";

const build = <E extends ChartEvent>(
  id: string,
  spec: StateSpec<E>
): StateNode<E> => {
  const children: Record<string, StateNode<E>> = {};

  for (const [key, child] of Object.entries(spec.children ?? {})) {
    children[key] = build(key, child);
  }

  return {
    active: false,
    children,
    current:
      spec.initial === undefined ? null : (children[spec.initial] ?? null),
    id,
    spec,
  };
};

const enter = <E extends ChartEvent>(
  node: StateNode<E>,
  event: E | null,
  from: string
): void => {
  const before = node.current;

  node.active = true;
  node.spec.enter?.(event, from);

  const first =
    node.spec.initial === undefined
      ? undefined
      : node.children[node.spec.initial];

  if (first && node.active && node.current === before) {
    node.current = first;
    enter(first, event, from);
  }
};

const exit = <E extends ChartEvent>(
  node: StateNode<E>,
  event: E | null,
  to: string
): void => {
  node.active = false;
  node.spec.exit?.(event, to);

  if (node.current?.active === true) {
    exit(node.current, event, to);
  }
};

const transition = <E extends ChartEvent>(
  node: StateNode<E>,
  path: string,
  event: E | null
): void => {
  let at = node;

  for (const id of path.split(".")) {
    const previous = at.current;
    const next = at.children[id];

    if (next === undefined) {
      throw new Error(`${at.id} has no state ${id}`);
    }

    if (previous !== next) {
      if (previous?.active === true) {
        exit(previous, event, id);
      }

      at.current = next;
      enter(next, event, previous?.id ?? START);

      if (!next.active) {
        return;
      }
    }

    at = next;
  }
};

const dispatch = <E extends ChartEvent>(node: StateNode<E>, event: E): void => {
  const child = node.current;
  const name: E["name"] = event.name;
  const handler: unknown = node.spec.on?.[name];

  if (typeof handler === "function") {
    Reflect.apply(handler, undefined, [event]);
  }

  if (node.active && child !== null && child === node.current) {
    dispatch(child, event);
  }
};

const pathOf = <E extends ChartEvent>(node: StateNode<E>): string =>
  node.current === null ? node.id : `${node.id}.${pathOf(node.current)}`;

const createChart = <E extends ChartEvent>(spec: StateSpec<E>): Chart<E> => {
  const root = build(ROOT, spec);

  enter(root, null, START);

  return {
    isIn: (path) => {
      let at: StateNode<E> = root;

      for (const id of path.split(".")) {
        if (at.current?.id !== id) {
          return false;
        }

        at = at.current;
      }

      return true;
    },
    path: () => pathOf(root).slice(ROOT.length + 1),
    send: (event) => {
      dispatch(root, event);
    },
    to: (path, event = null) => {
      transition(root, path, event);
    },
  };
};

export type { Chart, ChartEvent, StateSpec };
export { createChart };
