import { h } from "../dom";
import type { GroupId } from "../groups";
import { chevronOf } from "../kit/chevron";
import { copyButton } from "../kit/copy";
import { countOf } from "../kit/count";
import { rowOf, sepOf } from "../kit/row";
import { tileOf } from "../kit/tile";
import { TIER } from "../tiers";
import type { TierId } from "../tiers";

type TabModel = {
  readonly tier: TierId;
  readonly count: string;
  readonly selected: boolean;
};

type RowModel = {
  readonly key: string;
  readonly title: string;
  readonly group: GroupId;
  readonly ignored: boolean;
  readonly count: string;
  readonly selected: boolean;
  readonly next: string | null;
};

type Fold = "none" | "closed" | "open" | "head";

type ListModel = {
  readonly tabs: readonly TabModel[];
  readonly tab: TierId;
  readonly open: readonly RowModel[];
  readonly ignored: readonly RowModel[];
  readonly fold: Fold;
  readonly foot: boolean;
  readonly copied: boolean;
};

const BODY_ID = "l-body";
const IGNORED_ID = "l-ignored";
const COPY_ALL = "Copy all as a prompt";

const tabId = (tier: TierId): string => `l-tab-${tier}`;

const tabView = (tab: TabModel): HTMLButtonElement =>
  h(
    "button",
    {
      "aria-controls": BODY_ID,
      "aria-selected": String(tab.selected),
      class: "l-tab",
      "data-act": "list:tab",
      "data-key": `list:tab:${tab.tier}`,
      "data-tier": tab.tier,
      id: tabId(tab.tier),
      role: "tab",
      tabindex: tab.selected ? "0" : "-1",
      type: "button",
    },
    TIER[tab.tier].label,
    h("span", { "aria-hidden": "true", class: "k-count" }, tab.count),
    h("span", { class: "l-hidden" }, ` ${tab.count}`)
  );

const nextView = (at: string): HTMLElement =>
  h(
    "span",
    { "aria-hidden": "true", class: "l-next" },
    h("span", { class: "l-next-label" }, "Next"),
    countOf(at),
    chevronOf("right")
  );

const rowView = (row: RowModel): HTMLElement =>
  h(
    "div",
    { class: "l-slot", "data-key": `list:slot:${row.key}` },
    rowOf(
      {
        "aria-current": row.selected ? "true" : undefined,
        class: "l-row",
        "data-act": "list:row",
        "data-ignored": row.ignored,
        "data-key": `list:row:${row.key}`,
        "data-next": row.next !== null,
        "data-row": row.key,
      },
      tileOf(row.group, row.ignored),
      h("span", { class: "k-label l-title" }, row.title),
      h(
        "span",
        { class: "l-end" },
        h("span", { "aria-hidden": "true", class: "k-count" }, row.count),
        row.next === null ? null : nextView(row.next),
        chevronOf("right")
      ),
      h(
        "span",
        { class: "l-hidden" },
        row.ignored ? `, ${row.count}, ignored` : `, ${row.count}`
      )
    )
  );

const foldView = (model: ListModel): HTMLElement | null => {
  const label = `${model.ignored.length} ignored`;

  if (model.fold === "head") {
    return h(
      "div",
      { class: "l-head", "data-key": "list:head" },
      h("span", { class: "l-small" }, label)
    );
  }

  if (model.fold === "none") {
    return null;
  }

  const open = model.fold === "open";

  return h(
    "div",
    { class: "l-slot", "data-key": "list:slot:fold" },
    h(
      "button",
      {
        "aria-controls": open ? IGNORED_ID : undefined,
        "aria-expanded": String(open),
        class: "l-fold",
        "data-act": "list:fold",
        "data-key": "list:fold",
        type: "button",
      },
      h("span", { class: "l-small" }, label),
      chevronOf(open ? "up" : "down")
    )
  );
};

const ignoredView = (model: ListModel): HTMLElement | null =>
  model.fold === "open" || model.fold === "head"
    ? h(
        "div",
        {
          "aria-label": "Ignored",
          class: "l-group",
          "data-key": "list:ignored",
          id: IGNORED_ID,
          role: "group",
        },
        ...model.ignored.map(rowView)
      )
    : null;

const listView = (model: ListModel): HTMLElement[] => [
  h(
    "div",
    {
      "aria-label": "Tiers",
      class: "l-tabs",
      "data-key": "list:tabs",
      role: "tablist",
    },
    ...model.tabs.map(tabView)
  ),
  sepOf(),
  h(
    "div",
    {
      "aria-labelledby": tabId(model.tab),
      class: "l-body",
      "data-key": "list:body",
      id: BODY_ID,
      role: "tabpanel",
    },
    ...model.open.map(rowView),
    foldView(model),
    ignoredView(model)
  ),
  ...(model.foot
    ? [
        sepOf(),
        copyButton(
          { "data-act": "list:copy", "data-key": "list:copy" },
          COPY_ALL,
          model.copied
        ),
      ]
    : []),
];

export type { Fold, ListModel, RowModel, TabModel };
export { listView };
