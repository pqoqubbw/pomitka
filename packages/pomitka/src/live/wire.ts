const LIVE_PORT = 7457;

const MAX_ID = 64;

const MAX_TABS = 64;

const MAX_LINE = 2_097_152;

const TAB_ID = /^[\w-]{1,64}$/u;

const isTabId = (id: string): boolean => TAB_ID.test(id);

const LIVE_WAIT_MS = 8000;

const PROTOCOL = 2;

const HEADLESS = "pomitka.headless/1";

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
  isLoopbackHost,
  isLoopbackOrigin,
  isTabId,
};
