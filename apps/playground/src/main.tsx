import { Pomitka } from "pomitka/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { BadgeLab } from "./badge-lab";
import { Fresh } from "./fresh";

import "./demo.css";

const PARAMS = new URLSearchParams(location.search);
const PARAM = PARAMS.get("level");
const LEVEL = PARAM === "aaa" || PARAM === "aa" ? PARAM : undefined;

const OVERLAY = <Pomitka {...(LEVEL ? { level: LEVEL } : {})} />;

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      {PARAMS.has("badge") ? (
        <BadgeLab />
      ) : (
        <>
          {PARAMS.has("new") ? <Fresh /> : <App />}
          {PARAMS.has("off") ? null : OVERLAY}
        </>
      )}
    </StrictMode>
  );
}
