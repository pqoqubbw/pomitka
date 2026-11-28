import type { PanelId } from "./types";

const PANEL_ID: Readonly<Record<Exclude<PanelId, "none">, string>> = {
  list: "l-list",
  settings: "s-panel",
};

export { PANEL_ID };
