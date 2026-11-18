import { Pomitka } from "pomitka/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";

import "./demo.css";

const LEVEL =
  new URLSearchParams(location.search).get("level") === "aaa" ? "aaa" : "aa";

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
      {location.search.includes("off") ? null : <Pomitka level={LEVEL} />}
    </StrictMode>
  );
}
