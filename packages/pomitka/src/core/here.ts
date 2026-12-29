const NO_ORIGIN = "null";

const originIn = (address: string): string =>
  URL.canParse(address) ? new URL(address).origin : NO_ORIGIN;

const pageOrigin = (): string =>
  location.origin === NO_ORIGIN ? originIn(globalThis.origin) : location.origin;

const pageHost = (): string => {
  const origin = pageOrigin();

  return origin === NO_ORIGIN ? location.hostname : new URL(origin).hostname;
};

export { pageHost, pageOrigin };
