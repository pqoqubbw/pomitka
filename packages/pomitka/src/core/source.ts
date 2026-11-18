type Fiber = { type: unknown; return: Fiber | null; _debugInfo?: unknown };

const WRAPPERS =
  /^(?:Slot|Slottable|Primitive|Presence|Portal|Provider|Consumer|Context|ForwardRef|Memo|Fragment|Suspense|StrictMode|ErrorBoundary|Boundary|Router|InnerLayoutRouter|OuterLayoutRouter|RenderFromTemplateContext|ScrollAndFocusHandler|InnerScrollAndFocusHandler|LoadingBoundary|NotFoundBoundary|NotFoundErrorBoundary|RedirectBoundary|RedirectErrorBoundary|HTTPAccessFallbackBoundary|HotReload|AppRouter|ServerRoot|Root|Head|Anonymous)/u;

const INTERNAL =
  /^(?:__|SegmentViewNode$|SegmentStateProvider$|HotReload$|DevRoot)|(?:Context|Provider|Boundary|Router|Handler)$/u;

const CACHE = new WeakMap<Element, string[]>();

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

const componentChain = (el: Element, max = 2): string[] => {
  const cached = CACHE.get(el);

  if (cached) {
    return cached;
  }

  const names: string[] = [];
  let fiber = fiberOf(el);

  for (
    let steps = 0;
    fiber && names.length < max && steps < 200;
    steps += 1, fiber = fiber.return
  ) {
    for (const name of [nameOf(fiber.type), ...serverNames(fiber)]) {
      if (isShown(name) && names.at(-1) !== name && names.length < max) {
        names.push(name);
      }
    }
  }

  CACHE.set(el, names);

  return names;
};

export { componentChain };
