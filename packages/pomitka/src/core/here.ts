import { DOC } from "./doc";

const NO_ORIGIN = "null";

const originIn = (address: string): string =>
  URL.canParse(address) ? new URL(address).origin : NO_ORIGIN;

const hostIn = (address: string): string => {
  const origin = originIn(address);

  return origin === NO_ORIGIN ? "" : new URL(origin).hostname;
};

const pageOrigin = (): string =>
  location.origin === NO_ORIGIN ? originIn(globalThis.origin) : location.origin;

const pageHost = (): string =>
  location.hostname === "" ? hostIn(DOC.baseURI(document)) : location.hostname;

export { pageHost, pageOrigin };
