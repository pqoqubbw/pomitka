import type { Target } from "../../types";
import { h } from "../dom";
import { glyphOf, svgOf } from "../glyph";
import { GROUP, IMPROVE_GROUPS, WCAG_GROUPS } from "../groups";
import type { GroupId } from "../groups";
import {
  ICON_AGENTS,
  ICON_AUDIT,
  ICON_IMPROVE,
  ICON_LEVEL,
  ICON_LOCK,
  ICON_POWER,
  ICON_RINGS,
  ICON_STEPPER,
  ICON_THEME_DARK,
  ICON_TICK,
} from "../icon-data";
import type { Glyph } from "../icon-data";
import { chevronOf } from "../kit/chevron";
import { copyMark } from "../kit/copy";
import { countOf } from "../kit/count";
import { labelOf, rowOf, sepOf, trailOf } from "../kit/row";
import { tileOf } from "../kit/tile";
import { tipOf } from "../kit/tooltip";
import { PANEL_ID } from "../shell/panel-id";
import type { Theme } from "../tokens";

type Page = "main" | "wcag" | "improve" | "agents";

type Command = "init" | "check" | "verify";

type Model = {
  readonly page: Page;
  readonly version: string;
  readonly theme: Theme;
  readonly level: Target;
  readonly locked: boolean;
  readonly rings: boolean;
  readonly off: ReadonlySet<GroupId>;
  readonly copied: (command: Command) => boolean;
};

const ICON = 16;
const STEPPER = 12;
const LOCK = 10;

const TITLES: Readonly<Record<Exclude<Page, "main">, string>> = {
  agents: "Agents and CLI",
  improve: "Improve checks",
  wcag: "WCAG checks",
};

const COMMANDS: readonly (readonly [Command, string])[] = [
  ["init", "Set up for agents"],
  ["check", "Check this page"],
  ["verify", "Confirm fixes"],
];

const levelName = (level: Target): string => level.toUpperCase();

const iconOf = (glyph: Glyph): SVGSVGElement =>
  glyphOf(glyph, ICON, "glyph s-icon");

const themeGlyph = (): SVGSVGElement => {
  const svg = glyphOf(ICON_THEME_DARK, ICON);
  const path = svg.querySelector("path");
  const d = path?.getAttribute("d") ?? "";
  const at = d.indexOf("M", 1);

  path?.setAttribute("d", d.slice(0, at));

  svg.append(
    svgOf("path", {
      class: "s-arc",
      d: d.slice(at),
      "stroke-width": path?.getAttribute("stroke-width") ?? "",
    })
  );

  return svg;
};

const themeButton = (theme: Theme): HTMLElement => {
  const label = `Switch to ${theme === "light" ? "dark" : "light"} theme`;

  return h(
    "button",
    {
      "aria-label": label,
      class: "s-theme k-tipped",
      "data-act": "settings:theme",
      "data-key": "settings:theme",
      "data-theme": theme,
      type: "button",
    },
    themeGlyph(),
    tipOf(label)
  );
};

const chipOf = (level: Target, locked: boolean): HTMLElement => {
  const word = h("span", { class: "s-word" }, levelName(level));

  if (locked) {
    return h(
      "span",
      { class: "s-chip k-tipped", "data-locked": true },
      word,
      glyphOf(ICON_LOCK, LOCK, "glyph s-lock"),
      tipOf("Set in code", { code: `level: '${level}'` })
    );
  }

  return h(
    "span",
    { class: "s-chip" },
    word,
    glyphOf(ICON_STEPPER, STEPPER, "glyph s-arrows")
  );
};

const levelRow = (level: Target, locked: boolean): HTMLElement =>
  rowOf(
    {
      "aria-disabled": locked ? "true" : undefined,
      "aria-label": `WCAG level, ${levelName(level)}${locked ? ", set in code" : ""}`,
      class: "s-level",
      "data-act": "settings:level",
      "data-key": "settings:level",
      "data-press": !locked,
    },
    iconOf(ICON_LEVEL),
    labelOf("WCAG level"),
    chipOf(level, locked)
  );

const tickOf = (): SVGSVGElement => {
  const svg = glyphOf(ICON_TICK, ICON);

  svg.firstElementChild?.setAttribute("pathLength", "1");

  return svg;
};

const ringsRow = (on: boolean): HTMLElement =>
  rowOf(
    {
      "aria-checked": String(on),
      class: "s-rings",
      "data-act": "settings:rings",
      "data-key": "settings:rings",
      "data-press": true,
      role: "checkbox",
    },
    iconOf(ICON_RINGS),
    labelOf("Show rings"),
    h("span", { "aria-hidden": "true", class: "s-box" }, tickOf())
  );

const countIn = (
  groups: readonly GroupId[],
  off: ReadonlySet<GroupId>
): string => {
  const on = groups.filter((group) => !off.has(group)).length;

  return on === 0 ? "None" : `${on} of ${groups.length}`;
};

const navRow = (
  page: Exclude<Page, "main">,
  glyph: Glyph,
  count: string | null
): HTMLElement =>
  rowOf(
    {
      "aria-label":
        count === null
          ? undefined
          : `${TITLES[page]}, ${count.toLowerCase()} on`,
      class: "s-nav",
      "data-act": "settings:page",
      "data-key": `settings:${page}`,
      "data-page": page,
    },
    iconOf(glyph),
    labelOf(TITLES[page]),
    trailOf(count === null ? null : countOf(count), chevronOf("right"))
  );

const mainPage = (model: Model): HTMLElement[] => [
  h(
    "div",
    { class: "s-head" },
    h("span", { class: "s-name" }, "Pomitka"),
    h("span", { class: "s-ver" }, model.version),
    themeButton(model.theme)
  ),
  sepOf(),
  levelRow(model.level, model.locked),
  ringsRow(model.rings),
  sepOf(),
  navRow("wcag", ICON_AUDIT, countIn(WCAG_GROUPS, model.off)),
  navRow("improve", ICON_IMPROVE, countIn(IMPROVE_GROUPS, model.off)),
  navRow("agents", ICON_AGENTS, null),
  sepOf(),
  rowOf(
    { "data-act": "settings:hide", "data-key": "settings:hide" },
    iconOf(ICON_POWER),
    labelOf("Hide pomitka")
  ),
];

const backHead = (page: Exclude<Page, "main">): HTMLElement =>
  h(
    "div",
    { class: "s-top" },
    h(
      "button",
      {
        "aria-label": `Back from ${TITLES[page]}`,
        class: "s-back",
        "data-act": "settings:back",
        "data-key": "settings:back",
        type: "button",
      },
      chevronOf("left"),
      h("span", { class: "s-title" }, TITLES[page])
    )
  );

const groupRow = (group: GroupId, off: boolean): HTMLElement =>
  rowOf(
    {
      "aria-checked": String(!off),
      class: "s-group",
      "data-act": "settings:group",
      "data-group": group,
      "data-key": `settings:group:${group}`,
      role: "switch",
    },
    tileOf(group, off),
    labelOf(GROUP[group].label),
    h("span", { "aria-hidden": "true", class: "s-off" }, "Off")
  );

const commandRow = (
  command: Command,
  label: string,
  copied: boolean
): HTMLElement =>
  rowOf(
    {
      "aria-label": `${label}, ${command}, copy to clipboard`,
      class: "s-cmd",
      "data-act": "settings:cli",
      "data-command": command,
      "data-key": `settings:cli:${command}`,
    },
    labelOf(label),
    trailOf(
      h("span", { "aria-hidden": "true", class: "s-cmd-name" }, command),
      copyMark(copied)
    )
  );

const pageOf = (model: Model): HTMLElement[] => {
  if (model.page === "main") {
    return mainPage(model);
  }

  const rows =
    model.page === "agents"
      ? COMMANDS.map(([command, label]) =>
          commandRow(command, label, model.copied(command))
        )
      : (model.page === "wcag" ? WCAG_GROUPS : IMPROVE_GROUPS).map((group) =>
          groupRow(group, model.off.has(group))
        );

  return [backHead(model.page), sepOf(), ...rows];
};

const settingsView = (model: Model): HTMLElement =>
  h(
    "div",
    {
      "aria-label": "Pomitka settings",
      class: "k-surface k-panel sh-anchor s-panel",
      "data-key": "settings:root",
      "data-scope": true,
      "data-slice": "settings",
      id: PANEL_ID.settings,
      role: "dialog",
    },
    ...pageOf(model)
  );

export type { Command, Page };
export { COMMANDS, TITLES, levelName, settingsView };
