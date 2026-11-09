import { start } from "./lens";

const LOCAL_HOST =
  /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\]|.+\.localhost|.+\.local|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/u;

const script = document.currentScript;

const isLocal = (): boolean =>
  location.protocol === "file:" || LOCAL_HOST.test(location.hostname);

const boot = (): void => {
  const level = script?.dataset.level === "aaa" ? "aaa" : undefined;

  start(level ? { level } : {});
};

if (isLocal() || script?.dataset.force !== undefined) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
