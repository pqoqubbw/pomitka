// The brand canvas lives beside the orbit test page, never on it: /canvas/<page> is a page's
// canvas, /canvas/<page>/<frame> is one frame alone (what each canvas frame loads), and
// /canvas/<page>/page reads a page as one long page.
import { Suspense, lazy } from "react";

import { Canvas } from "./canvas";
import { pageOf } from "./registry";
import { applyTheme, saved } from "./theme";

import "./canvas.css";

const LongPage = lazy(async () => await import("./long-page"));

const CanvasRoute = () => {
  const parts = location.pathname.split("/");
  const name = parts[3] ?? "";
  const page = pageOf(parts[2]);
  const frame = page.frames.find((each) => each.name === name);

  // A frame on the canvas wears the canvas's theme; alone, it wears the saved one.
  if (window.top === window) {
    applyTheme(saved());
  }

  if (name === "") {
    return <Canvas page={page} />;
  }

  if (name === "page") {
    return (
      <Suspense>
        <LongPage page={page} />
      </Suspense>
    );
  }

  if (!frame) {
    return (
      <main className="cv-missing">
        <h1>no frame called {name}</h1>
        <a href={`/canvas/${page.slug}`}>back to the {page.title} canvas</a>
      </main>
    );
  }

  return (
    <main className="cv-alone">
      <h1 className="sr-only">{frame.idea}</h1>
      <Suspense>
        <frame.View />
      </Suspense>
    </main>
  );
};

export { CanvasRoute };
