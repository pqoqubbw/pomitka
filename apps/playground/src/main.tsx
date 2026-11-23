import { Pomitka } from "pomitka/react";
import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { Fresh } from "./fresh";

import "./demo.css";

const PARAM = new URLSearchParams(location.search).get("level");
const LEVEL = PARAM === "aaa" || PARAM === "aa" ? PARAM : undefined;

// The brand canvas, at /canvas, loads only there, so the orbit test page stays as it is.
const CanvasRoute = lazy(async () => {
  const { CanvasRoute: Route } = await import("./canvas/route");

  return { default: Route };
});

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      {location.pathname.startsWith("/canvas") ? (
        <Suspense>
          <CanvasRoute />
        </Suspense>
      ) : (
        <>
          {location.search.includes("new") ? <Fresh /> : <App />}
          {location.search.includes("off") ? null : (
            <Pomitka {...(LEVEL ? { level: LEVEL } : {})} />
          )}
        </>
      )}
    </StrictMode>
  );
}
