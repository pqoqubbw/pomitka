const LIVE_PORT = 7457;

const MAX_ID = 64;

const MAX_TABS = 64;

const MAX_LINE = 1_900_000;

const TAB_ID = /^[\w-]{1,64}$/u;

const isTabId = (id: string): boolean => TAB_ID.test(id);

const LIVE_WAIT_MS = 8000;

const PROTOCOL = 2;

const SERVICE_PROTOCOL = 3;

const HEADLESS = "pomitka.headless/1";

const PAIRED = /(?<lead>[#&])pomitka-pair=[^&]*&?/gu;

const withoutPairing = (url: string): string =>
  url.replaceAll(PAIRED, (_, lead: string) => lead).replace(/[#&]$/u, "");

const LOOPBACK_HOST =
  /^(?:localhost|[\w-]+(?:\.[\w-]+)*\.localhost|127(?:\.\d{1,3}){3}|\[::1\])$/u;

const LOOPBACK_ORIGIN =
  /^https?:\/\/(?:localhost|[\w-]+(?:\.[\w-]+)*\.localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/u;

const isLoopbackHost = (host: string): boolean => LOOPBACK_HOST.test(host);

const isLoopbackOrigin = (origin: string): boolean =>
  LOOPBACK_ORIGIN.test(origin);

export {
  HEADLESS,
  LIVE_PORT,
  LIVE_WAIT_MS,
  MAX_ID,
  MAX_LINE,
  MAX_TABS,
  PROTOCOL,
  SERVICE_PROTOCOL,
  isLoopbackHost,
  isLoopbackOrigin,
  isTabId,
  withoutPairing,
};
