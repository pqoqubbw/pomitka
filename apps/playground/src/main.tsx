import { Pomitka } from "pomitka/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";

import "./demo.css";

const PARAM = new URLSearchParams(location.search).get("level");
const LEVEL = PARAM === "aaa" || PARAM === "aa" ? PARAM : undefined;

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
      {location.search.includes("off") ? null : (
        <Pomitka {...(LEVEL ? { level: LEVEL } : {})} />
      )}
    </StrictMode>
  );
}
