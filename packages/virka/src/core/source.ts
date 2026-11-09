type Fiber = { type: unknown; return: Fiber | null };

const WRAPPERS =
  /^(Slot|Slottable|Primitive|Presence|Portal|Provider|Consumer|Context|ForwardRef|Memo|Fragment|Suspense|StrictMode|ErrorBoundary|Boundary|Router|InnerLayoutRouter|OuterLayoutRouter|RenderFromTemplateContext|ScrollAndFocusHandler|InnerScrollAndFocusHandler|LoadingBoundary|NotFoundBoundary|NotFoundErrorBoundary|RedirectBoundary|RedirectErrorBoundary|HTTPAccessFallbackBoundary|HotReload|AppRouter|ServerRoot|Root|Head|Anonymous)/;

const cache = new WeakMap<Element, string[]>();

const fiberOf = (el: Element): Fiber | null => {
  for (const key in el) {
    if (key.startsWith("__reactFiber$")) {
      return (el as unknown as Record<string, Fiber>)[key] ?? null;
    }
  }

  return null;
};

const nameOf = (type: unknown): string | null => {
  if (typeof type === "function") {
    const fn = type as { displayName?: string; name?: string };

    return fn.displayName || fn.name || null;
  }

  if (type && typeof type === "object") {
    const obj = type as {
      displayName?: string;
      render?: { displayName?: string; name?: string };
      type?: unknown;
    };

    return (
      obj.displayName ||
      obj.render?.displayName ||
      obj.render?.name ||
      nameOf(obj.type)
    );
  }

  return null;
};

const componentChain = (el: Element, max = 2): string[] => {
  const cached = cache.get(el);

  if (cached) {
    return cached;
  }

  const names: string[] = [];
  let fiber = fiberOf(el);

  for (
    let steps = 0;
    fiber && names.length < max && steps < 200;
    steps++, fiber = fiber.return
  ) {
    const name = nameOf(fiber.type);

    if (!name || !/^[A-Z]/.test(name) || WRAPPERS.test(name)) {
      continue;
    }

    if (names.at(-1) !== name) {
      names.push(name);
    }
  }

  cache.set(el, names);

  return names;
};

export { componentChain };
