import { start } from "./lens";

type Injected = { force?: boolean; level?: string; overlay?: boolean };

const LOCAL_HOST =
  /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\]|.+\.localhost|.+\.local|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/u;

const SCOPE: typeof globalThis & { __POMITKA__?: Injected } = globalThis;

const script = document.currentScript;

const injected = SCOPE.__POMITKA__ ?? {};

const isLocal = (): boolean =>
  location.protocol === "file:" || LOCAL_HOST.test(location.hostname);

const boot = (): void => {
  const level =
    (injected.level ?? script?.dataset.level) === "aaa" ? "aaa" : undefined;

  start({
    ...(level ? { level } : {}),
    ...(injected.overlay === false ? { overlay: false } : {}),
  });
};

if (
  isLocal() ||
  injected.force === true ||
  script?.dataset.force !== undefined
) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
