import { DOC } from "../core/doc";

const whenReady = (run: () => void): void => {
  if (DOC.readyState(document) === "loading") {
    DOC.addEventListener(document, "DOMContentLoaded", run, { once: true });
  } else {
    run();
  }
};

const warnNotStarted = (error: unknown): void => {
  console.warn("pomitka: could not start, so it stays off on this page", error);
};

export { warnNotStarted, whenReady };
