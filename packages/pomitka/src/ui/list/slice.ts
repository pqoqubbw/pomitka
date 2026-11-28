import { sentence } from "../category";
import { EDGE } from "../dock";
import { h } from "../dom";
import type { Findings, RuleRow } from "../findings";
import { keepOrder, rowOrder } from "../findings";
import { countText } from "../kit/count";
import { BADGE_STACK, LIST_SHARE } from "../metrics";
import { morphInto } from "../reconcile";
import type { Painted, Slice, SliceFactory } from "../shell/types";
import type { TierId } from "../tiers";
import { listView } from "./view";
import type { Fold, ListModel, RowModel } from "./view";

type Selected = { readonly key: string; readonly el: Element };

const COPY_ID = "list:copy";
const IGNORED = ":ignored";
const TAB_KEYS: ReadonlySet<string> = new Set([
  "ArrowLeft",
  "ArrowRight",
  "End",
  "Home",
]);

const twinOf = (key: string): string =>
  key.endsWith(IGNORED) ? key.slice(0, -IGNORED.length) : `${key}${IGNORED}`;

const nextOf = (
  els: readonly Element[],
  from: Element
): Element | undefined => {
  const at = els.indexOf(from);

  if (at !== -1) {
    return els[(at + 1) % els.length];
  }

  return (
    els.find(
      (el) =>
        Math.floor(
          from.compareDocumentPosition(el) / Node.DOCUMENT_POSITION_FOLLOWING
        ) %
          2 ===
        1
    ) ?? els[0]
  );
};

const titleOf = (row: RuleRow): string =>
  sentence(row.meta?.meta.title ?? row.rule);

const pickTab = (data: Findings, prefer: TierId | null): TierId | null => {
  if (prefer !== null && data.shown.includes(prefer)) {
    return prefer;
  }

  return (
    data.shown.find((tier) => data.tiers[tier].count > 0) ??
    data.shown[0] ??
    null
  );
};

const listSlice: SliceFactory = (ctx): Slice => {
  const root = h("section", {
    "aria-label": "Findings",
    class: "k-surface k-panel sh-anchor l-list",
    "data-key": "list:root",
    "data-scope": "",
    "data-slice": "list",
    role: "dialog",
  });
  const order = new Map<TierId, readonly string[]>();
  const folds = new Set<TierId>();
  let tab: TierId | null = null;
  let selected: Selected | null = null;
  let hovered: string | null = null;
  let sig = "";
  let fresh = true;
  let instant = false;

  const bodyOf = (): HTMLElement | null =>
    root.querySelector<HTMLElement>(".l-body");

  const rowsOf = (data: Findings, tier: TierId): RuleRow[] => {
    const { ignored, open } = data.tiers[tier];
    const all = [...open, ...ignored];
    const known = order.get(tier);
    const sorted =
      known === undefined
        ? [...rowOrder(open), ...rowOrder(ignored)]
        : keepOrder(known, all);

    order.set(
      tier,
      sorted.map((row) => row.key)
    );

    return sorted;
  };

  const syncSelected = (data: Findings): void => {
    const at = ctx.card();

    if (
      selected === null ||
      at === null ||
      at.from !== "list" ||
      at.el !== selected.el
    ) {
      selected = null;

      return;
    }

    if (data.row(selected.key) !== undefined) {
      return;
    }

    const twin = data.row(twinOf(selected.key));

    if (twin?.els.includes(selected.el) === true) {
      selected = { el: selected.el, key: twin.key };

      if (twin.ignored) {
        folds.add(twin.tier);
      }
    } else {
      selected = null;
    }
  };

  const syncHalo = (data: Findings): void => {
    const lit = new Set([
      ...(selected === null ? [] : (data.row(selected.key)?.els ?? [])),
      ...(hovered === null ? [] : (data.row(hovered)?.els ?? [])),
    ]);

    ctx.setView({ halo: [...lit] });
  };

  const rowModel = (row: RuleRow): RowModel => {
    const picked = selected?.key === row.key ? selected.el : null;
    const next =
      picked === null || row.els.length < 2
        ? undefined
        : nextOf(row.els, picked);

    return {
      count: countText(row.els.length),
      group: row.group,
      ignored: row.ignored,
      key: row.key,
      next:
        next === undefined
          ? null
          : `${countText(row.els.indexOf(next) + 1)} of ${countText(row.els.length)}`,
      selected: picked !== null,
      title: titleOf(row),
    };
  };

  const fold = (data: Findings, tier: TierId): Fold => {
    const { ignored, open } = data.tiers[tier];

    if (ignored.length === 0) {
      return "none";
    }

    if (open.length === 0) {
      return "head";
    }

    return folds.has(tier) ? "open" : "closed";
  };

  const modelOf = (data: Findings, tier: TierId): ListModel => {
    const rows = rowsOf(data, tier).map(rowModel);

    return {
      copied: ctx.copied(COPY_ID),
      fold: fold(data, tier),
      foot: data.tiers[tier].open.length > 0,
      ignored: rows.filter((row) => row.ignored),
      open: rows.filter((row) => !row.ignored),
      tab: tier,
      tabs: data.shown.map((shown) => ({
        count: countText(data.tiers[shown].count),
        selected: shown === tier,
        tier: shown,
      })),
    };
  };

  const fit = (): void => {
    const body = bodyOf();

    if (body === null) {
      return;
    }

    const cap = Math.min(
      Math.round(innerHeight * LIST_SHARE),
      innerHeight - BADGE_STACK - EDGE
    );
    const spare = cap - (root.offsetHeight - body.offsetHeight);
    let best = 0;

    if (body.scrollHeight > spare) {
      for (const slot of body.querySelectorAll<HTMLElement>(".l-slot")) {
        const cut = slot.offsetTop + slot.offsetHeight / 2;

        if (cut > spare) {
          break;
        }

        best = cut;
      }
    }

    body.style.maxHeight = best > 0 ? `${best}px` : "";

    if (fresh) {
      fresh = false;
      body.scrollTop = 0;
    }
  };

  const select = (tier: TierId): void => {
    if (tier === tab) {
      return;
    }

    tab = tier;
    order.delete(tier);
    fresh = true;
    instant = true;
    ctx.schedule();
  };

  const paint = (): Painted => {
    const data = ctx.data();

    syncSelected(data);
    tab = pickTab(data, tab);

    if (tab === null) {
      sig = "";
      ctx.setOpen("none");

      return ctx.region("panel", "", () => []);
    }

    syncHalo(data);

    const opened = ctx.region("panel", "list", () => [root]);
    const model = modelOf(data, tab);
    const next = JSON.stringify(model);

    if (!opened && next === sig) {
      return false;
    }

    sig = next;
    morphInto(root, listView(model));
    fit();

    if (instant) {
      instant = false;

      return "instant";
    }

    return true;
  };

  const step = (node: HTMLElement): void => {
    const row = ctx.data().row(node.dataset.row ?? "");

    if (row === undefined) {
      return;
    }

    const again = selected?.key === row.key ? selected.el : null;
    const el = again === null ? row.els[0] : nextOf(row.els, again);
    const issue = row.issues.find((item) => item.el === el);

    if (el === undefined || issue === undefined) {
      return;
    }

    selected = { el, key: row.key };
    ctx.reveal(el);
    ctx.openCard(el, { from: "list", key: issue.key, rule: row.rule });

    if (again !== null && row.els.length > 1) {
      ctx.announce(
        `${titleOf(row)}, ${row.els.indexOf(el) + 1} of ${row.els.length}`
      );
    }
  };

  const key = (event: KeyboardEvent, node: HTMLElement): boolean => {
    if (node.dataset.act !== "list:tab" || !TAB_KEYS.has(event.key)) {
      return false;
    }

    const { shown } = ctx.data();
    const { length } = shown;
    let index = shown.indexOf(tab ?? "certain");

    if (event.key === "Home") {
      index = 0;
    } else if (event.key === "End") {
      index = length - 1;
    } else {
      index = (index + (event.key === "ArrowRight" ? 1 : -1) + length) % length;
    }

    const tier = shown[index];

    if (tier !== undefined) {
      select(tier);
      ctx.focusSoon(`list:tab:${tier}`);
    }

    return true;
  };

  return {
    actions: {
      copy: () => {
        const data = ctx.data();
        const issues = data.shown.flatMap((tier) =>
          rowsOf(data, tier)
            .filter((row) => !row.ignored)
            .flatMap((row) => row.issues)
        );

        ctx.copy(ctx.instance.markdown(issues), COPY_ID);
      },
      fold: () => {
        if (tab === null) {
          return;
        }

        if (!folds.delete(tab)) {
          folds.add(tab);
        }

        ctx.schedule();
      },
      row: step,
      tab: (node) => {
        const tier = ctx
          .data()
          .shown.find((shown) => shown === node.dataset.tier);

        if (tier !== undefined) {
          select(tier);
        }
      },
    },
    hover: (node) => {
      const next =
        node?.dataset.act === "list:row" ? (node.dataset.row ?? null) : null;

      if (next !== hovered) {
        hovered = next;
        syncHalo(ctx.data());
      }
    },
    id: "list",
    key,
    opened: (panel) => {
      if (panel !== "list") {
        return;
      }

      const data = ctx.data();

      syncSelected(data);
      tab = pickTab(data, data.row(selected?.key ?? "")?.tier ?? null);
      order.clear();
      folds.clear();
      hovered = null;
      fresh = true;

      if (selected?.key.endsWith(IGNORED) === true && tab !== null) {
        folds.add(tab);
      }
    },
    paint,
  };
};

export { listSlice };
