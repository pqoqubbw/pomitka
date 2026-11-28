import type { CardCopy } from "../../types";
import { h } from "../dom";
import { glyphOf } from "../glyph";
import { GROUP } from "../groups";
import type { GroupId } from "../groups";
import { ICON_COPY_PROMPT, ICON_SPEC } from "../icon-data";
import { chevronOf } from "../kit/chevron";
import { copyMark } from "../kit/copy";
import { countOf } from "../kit/count";
import { tileOf } from "../kit/tile";
import { tipOf } from "../kit/tooltip";
import { bodyOf } from "./body";
import type { Spec } from "./spec";
import type { TagPart } from "./tag";

type Page = { readonly index: number; readonly total: number };

type CardModel = {
  readonly id: number;
  readonly group: GroupId;
  readonly host: string | null;
  readonly tag: readonly TagPart[];
  readonly title: string;
  readonly copy: CardCopy;
  readonly spec: Spec;
  readonly page: Page | null;
  readonly ignored: boolean;
  readonly canIgnore: boolean;
  readonly copied: boolean;
};

const SPEC_ICON = 16;
const PROMPT_ICON = 14;

const buttonOf = (verb: string, label: string): HTMLButtonElement =>
  h(
    "button",
    {
      class: "c-btn",
      "data-act": `card:${verb}`,
      "data-key": `card:${verb}`,
      type: "button",
    },
    label
  );

const tagOf = (parts: readonly TagPart[]): HTMLElement =>
  h(
    "code",
    { class: "c-tag" },
    ...parts.map((part) =>
      part.role === "value"
        ? h("bdi", { "data-role": part.role }, part.text)
        : h("span", { "data-role": part.role }, part.text)
    )
  );

const pagerOf = (page: Page): HTMLElement =>
  h(
    "div",
    { class: "c-pager" },
    h(
      "button",
      {
        "aria-label": "Previous finding",
        class: "c-icon",
        "data-act": "card:prev",
        "data-key": "card:prev",
        type: "button",
      },
      chevronOf("left")
    ),
    countOf(`${page.index + 1} of ${page.total}`),
    h(
      "button",
      {
        "aria-label": "Next finding",
        class: "c-icon",
        "data-act": "card:next",
        "data-key": "card:next",
        type: "button",
      },
      chevronOf("right")
    )
  );

const specOf = (spec: Spec): HTMLElement | null =>
  spec.href === null
    ? null
    : h(
        "a",
        {
          "aria-label": `${spec.label}, opens in a new tab`,
          class: "c-icon c-spec k-tipped",
          "data-key": "card:spec",
          href: spec.href,
          rel: "noopener noreferrer",
          target: "_blank",
        },
        glyphOf(ICON_SPEC, SPEC_ICON),
        tipOf(spec.label, { newTab: true })
      );

const footOf = (model: CardModel): HTMLElement =>
  h(
    "div",
    { class: "c-foot" },
    model.page === null ? null : pagerOf(model.page),
    model.ignored ? buttonOf("restore", "Restore") : null,
    !model.ignored && model.canIgnore ? buttonOf("ignore", "Ignore") : null,
    model.ignored
      ? null
      : h(
          "button",
          {
            class: "c-btn c-prompt",
            "data-act": "card:copy",
            "data-key": "card:copy",
            type: "button",
          },
          copyMark(model.copied, ICON_COPY_PROMPT, PROMPT_ICON),
          "Copy prompt"
        )
  );

const cardView = (model: CardModel): HTMLElement =>
  h(
    "div",
    {
      "aria-describedby": `c-line-${model.id}`,
      "aria-labelledby": `c-title-${model.id}`,
      class: "k-surface c-card",
      "data-key": `card:${model.id}`,
      "data-scope": true,
      "data-slice": "card",
      role: "dialog",
    },
    h(
      "div",
      { class: "c-head" },
      tileOf(model.group, model.ignored),
      h(
        "div",
        { class: "c-where" },
        h("span", { class: "c-sr" }, `${GROUP[model.group].label}, `),
        model.host === null ? null : h("span", { class: "c-host" }, model.host),
        tagOf(model.tag)
      ),
      specOf(model.spec)
    ),
    h("h2", { class: "c-title", id: `c-title-${model.id}` }, model.title),
    bodyOf(model.copy, `c-line-${model.id}`),
    footOf(model)
  );

export type { CardModel, Page };
export { cardView };
