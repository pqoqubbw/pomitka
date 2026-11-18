type Fiber = { type: unknown; return: Fiber | null; _debugInfo?: unknown };

const WRAPPERS =
  /^(?:Slot|Slottable|Primitive|Presence|Portal|Provider|Consumer|Context|ForwardRef|Memo|Fragment|Suspense|StrictMode|ErrorBoundary|Boundary|Router|InnerLayoutRouter|OuterLayoutRouter|RenderFromTemplateContext|ScrollAndFocusHandler|InnerScrollAndFocusHandler|LoadingBoundary|NotFoundBoundary|NotFoundErrorBoundary|RedirectBoundary|RedirectErrorBoundary|HTTPAccessFallbackBoundary|HotReload|AppRouter|ServerRoot|Root|Head|Anonymous)/u;

const INTERNAL =
  /^(?:__|SegmentViewNode$|SegmentStateProvider$|HotReload$|DevRoot)|(?:Context|Provider|Boundary|Router|Handler)$/u;

type SourceResolver = {
  framework: string;
  chain: (el: Element, max: number) => string[] | null;
};

type Chains = {
  chainOf: (el: Element, max?: number) => string[];
  clear: () => void;
};

const MAX_FIBER_STEPS = 200;
const CHAIN_MAX = 2;

const isFiber = (value: unknown): value is Fiber =>
  (typeof value === "object" || typeof value === "function") && value !== null;

const fiberOf = (el: Element): Fiber | null => {
  for (const key in el) {
    if (key.startsWith("__reactFiber$")) {
      const value: unknown = Reflect.get(el, key);

      return isFiber(value) ? value : null;
    }
  }

  return null;
};

const nonEmpty = (value: string | null | undefined): string | null =>
  typeof value === "string" && value !== "" ? value : null;

const nameOf = (type: unknown): string | null => {
  if (typeof type === "function") {
    const fn = type as { displayName?: string; name?: string };

    return nonEmpty(fn.displayName) ?? nonEmpty(fn.name);
  }

  if (typeof type === "object" && type !== null) {
    const obj = type as {
      displayName?: string;
      render?: { displayName?: string; name?: string };
      type?: unknown;
    };

    return (
      nonEmpty(obj.displayName) ??
      nonEmpty(obj.render?.displayName) ??
      nonEmpty(obj.render?.name) ??
      nameOf(obj.type)
    );
  }

  return null;
};

const serverNames = (fiber: Fiber): string[] =>
  Array.isArray(fiber._debugInfo)
    ? fiber._debugInfo
        .flatMap((entry: unknown) =>
          typeof entry === "object" &&
          entry !== null &&
          "name" in entry &&
          typeof entry.name === "string"
            ? [entry.name]
            : []
        )
        .toReversed()
    : [];

const isShown = (name: string | null): name is string =>
  name !== null &&
  /^[A-Z]/u.test(name) &&
  !WRAPPERS.test(name) &&
  !INTERNAL.test(name);

const reactChain = (el: Element, max: number): string[] | null => {
  let fiber = fiberOf(el);

  if (fiber === null) {
    return null;
  }

  const names: string[] = [];

  for (
    let steps = 0;
    fiber && names.length < max && steps < MAX_FIBER_STEPS;
    steps += 1, fiber = fiber.return
  ) {
    for (const name of [nameOf(fiber.type), ...serverNames(fiber)]) {
      if (isShown(name) && names.at(-1) !== name && names.length < max) {
        names.push(name);
      }
    }
  }

  return names;
};

const REACT_SOURCE: SourceResolver = { chain: reactChain, framework: "react" };

const DEFAULT_SOURCES: readonly SourceResolver[] = [REACT_SOURCE];

const createChains = (
  sources: readonly SourceResolver[] = DEFAULT_SOURCES
): Chains => {
  let cache = new WeakMap<Element, string[]>();

  const chainOf = (el: Element, max = CHAIN_MAX): string[] => {
    const cached = cache.get(el);

    if (cached && max === CHAIN_MAX) {
      return cached;
    }

    let names: string[] = [];

    for (const source of sources) {
      try {
        const found = source.chain(el, max);

        if (found !== null) {
          names = found;
          break;
        }
      } catch {
        names = [];
      }
    }

    if (max === CHAIN_MAX) {
      cache.set(el, names);
    }

    return names;
  };

  const clear = (): void => {
    cache = new WeakMap();
  };

  return { chainOf, clear };
};

const SHARED = createChains();

const componentChain: Chains["chainOf"] = SHARED.chainOf;

export type { Chains, SourceResolver };
export { DEFAULT_SOURCES, REACT_SOURCE, componentChain, createChains };
