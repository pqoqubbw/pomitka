const NO_ORIGIN = "null";

const originIn = (address: string): string =>
  URL.canParse(address) ? new URL(address).origin : NO_ORIGIN;

const inherited = (): string => {
  const own = Object.getOwnPropertyDescriptor(globalThis, "origin");

  return own !== undefined && "value" in own
    ? NO_ORIGIN
    : originIn(globalThis.origin);
};

const pageOrigin = (): string =>
  location.origin === NO_ORIGIN ? inherited() : location.origin;

const pageHost = (): string => {
  const origin = pageOrigin();

  return origin === NO_ORIGIN ? location.hostname : new URL(origin).hostname;
};

export { pageHost, pageOrigin };
