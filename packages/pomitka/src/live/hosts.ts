const HOSTS_KEY = Symbol.for("pomitka.shadow-hosts/1");

const HOSTS_SCOPE: typeof globalThis & { [HOSTS_KEY]?: WeakSet<Element> } =
  globalThis;

const hostSet = (): WeakSet<Element> | null => {
  const current = HOSTS_SCOPE[HOSTS_KEY];

  return current instanceof WeakSet ? current : null;
};

const isTrackedHost = (el: Element): boolean => hostSet()?.has(el) ?? false;

const isAttach = (value: unknown): value is Element["attachShadow"] =>
  typeof value === "function";

const trackHosts = (): void => {
  if (hostSet() !== null) {
    return;
  }

  const descriptor = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "attachShadow"
  );
  const original: unknown = descriptor?.value;

  if (
    descriptor === undefined ||
    descriptor.configurable !== true ||
    !isAttach(original)
  ) {
    return;
  }

  const native = original;

  const hosts = new WeakSet<Element>();

  Object.defineProperty(HOSTS_SCOPE, HOSTS_KEY, {
    configurable: false,
    enumerable: false,
    value: hosts,
    writable: false,
  });

  Object.defineProperty(Element.prototype, "attachShadow", {
    ...descriptor,
    value(this: Element, init: ShadowRootInit): ShadowRoot {
      hosts.add(this);

      return native.call(this, init);
    },
  });
};

export { hostSet, isTrackedHost, trackHosts };
