import { h } from "../dom";
import type { Findings } from "../findings";
import { svgOf } from "../glyph";
import { ICON_MARK } from "../icon-data";
import { countText } from "../kit/count";
import { BADGE } from "../metrics";
import { moving } from "../motion";
import { neighbour } from "../shell/corner";
import { PANEL_ID } from "../shell/panel-id";
import type { PanelId, Slice, SliceFactory } from "../shell/types";
import { TIER, TIERS } from "../tiers";
import type { TierId } from "../tiers";
import { createDrag } from "./drag";
import { createPill } from "./pill";

const ARROWS: ReadonlySet<string> = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
]);

const MARK = ICON_MARK.parts[0]?.[2] ?? "";

const MARK_INSET = 4;
const MARK_SIZE = BADGE - MARK_INSET * 2;

let faces = 0;

const markOf = (): SVGSVGElement => {
  faces += 1;

  const id = `pomitka-mark-${faces}`;
  const svg = svgOf("svg", {
    "aria-hidden": "true",
    class: "b-mark",
    height: String(BADGE),
    viewBox: `0 0 ${BADGE} ${BADGE}`,
    width: String(BADGE),
  });
  const face = svgOf("linearGradient", {
    id,
    x1: "0",
    x2: "0",
    y1: "0",
    y2: "1",
  });
  const defs = svgOf("defs", {});
  const scale = MARK_SIZE / (ICON_MARK.box[2] ?? MARK_SIZE);

  face.append(
    svgOf("stop", { class: "b-face-top", offset: "0" }),
    svgOf("stop", { class: "b-face-bottom", offset: "1" })
  );

  svg.append(
    defs,
    svgOf("path", {
      class: "b-face",
      d: MARK,
      fill: `url(#${id})`,
      transform: `translate(${MARK_INSET} ${MARK_INSET}) scale(${scale})`,
    })
  );

  defs.append(face);

  return svg;
};

const ignoredOf = (data: Findings): number =>
  TIERS.reduce(
    (sum, tier) =>
      sum +
      data.tiers[tier].ignored.reduce((rows, row) => rows + row.els.length, 0),
    0
  );

const countOf = (
  data: Findings
): { text: string; tier: TierId | "ignored" } | null => {
  const open = TIERS.reduce((sum, tier) => sum + data.tiers[tier].count, 0);

  if (data.worst !== null) {
    return { text: countText(open), tier: data.worst };
  }

  const ignored = ignoredOf(data);

  return ignored > 0 ? { text: countText(ignored), tier: "ignored" } : null;
};

const labelOf = (data: Findings, first: boolean): string => {
  if (first) {
    return "pomitka, checking";
  }

  const counts = TIERS.filter((tier) => data.tiers[tier].count > 0).map(
    (tier) => `${data.tiers[tier].count} ${TIER[tier].phrase}`
  );

  if (counts.length > 1) {
    const total = TIERS.reduce((sum, tier) => sum + data.tiers[tier].count, 0);

    return `pomitka, ${countText(total)} open: ${counts.join(", ")}`;
  }

  if (counts.length > 0) {
    return `pomitka, ${counts.join(", ")}`;
  }

  if (ignoredOf(data) > 0) {
    return `pomitka, ${ignoredOf(data)} ignored`;
  }

  return `pomitka, ${data.allOff ? "all checks are off" : "nothing to fix"}`;
};

const setAttr = (node: Element, name: string, value: string | null): void => {
  if (value === null) {
    node.removeAttribute(name);
  } else if (node.getAttribute(name) !== value) {
    node.setAttribute(name, value);
  }
};

const badgeSlice: SliceFactory = (ctx): Slice => {
  const pill = createPill();
  const logo = h(
    "button",
    {
      "aria-expanded": "false",
      "aria-haspopup": "dialog",
      "aria-label": "pomitka settings",
      class: "b-logo",
      "data-act": "badge:settings",
      "data-key": "badge:settings",
      "data-press": true,
      type: "button",
    },
    markOf()
  );
  const badge = h("div", { class: "b-badge" }, logo, pill.node);
  const root = h("div", { class: "b-root", "data-slice": "badge" }, badge);

  let shown: TierId | null = null;

  const drag = createDrag({
    corner: () => ctx.view().corner,
    drop: (corner) => {
      delete root.dataset.lifted;
      ctx.setView({ corner });
    },
    handle: badge,
    lift: () => {
      root.dataset.lifted = "";
      ctx.closeCard();
      ctx.setOpen("none");
    },
    moving: () => moving(badge),
  });

  const settings = (node: HTMLElement): boolean => {
    if (!drag.lifted()) {
      ctx.setOpen("settings", node);
    }

    return true;
  };

  const move = (key: string): void => {
    const { corner } = ctx.view();
    const next = neighbour(corner, key);

    if (next !== corner) {
      ctx.setView({ corner: next });
      ctx.announce(`Moved to the ${next.replace("-", " ")}`);
    }
  };

  const clicked = (event: Event): boolean =>
    !drag.lifted() &&
    !(drag.swallows() && event instanceof MouseEvent && event.detail > 0);

  const toggle = (panel: Exclude<PanelId, "none">, node: HTMLElement): void => {
    ctx.setOpen(ctx.open() === panel ? "none" : panel, node);
  };

  const expose = (node: Element, panel: Exclude<PanelId, "none">): void => {
    const expanded = ctx.open() === panel;

    setAttr(node, "aria-expanded", String(expanded));
    setAttr(node, "aria-controls", expanded ? PANEL_ID[panel] : null);
  };

  return {
    actions: {
      open: (node, event) => {
        if (clicked(event)) {
          toggle("list", node);
        }
      },
      settings: (node, event) => {
        if (clicked(event)) {
          toggle("settings", node);
        }
      },
    },
    destroy: drag.destroy,
    id: "badge",
    key: (event, node) => {
      if (event.key === "Escape") {
        return drag.cancel();
      }

      if (
        event.key === "ContextMenu" ||
        (event.key === "F10" && event.shiftKey)
      ) {
        return settings(node);
      }

      if (
        !ARROWS.has(event.key) ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return false;
      }

      if (!drag.lifted()) {
        move(event.key);
      }

      return true;
    },
    menu: (_event, node) => settings(node),
    paint: () => {
      ctx.region("badge", "", () => [root]);

      const data = ctx.data();
      const first = ctx.instance.stats().passes === 0;
      const worst = first ? null : data.worst;

      if (worst !== shown && worst !== null && shown !== null && ctx.keyed()) {
        ctx.still();
      }

      shown = worst;

      const count = first ? null : countOf(data);

      pill.set(count, ctx.keyed());

      const label = labelOf(data, first);

      setAttr(pill.hit, "aria-label", label);

      setAttr(
        logo,
        "aria-label",
        count === null ? `${label}, settings` : "pomitka settings"
      );

      expose(pill.hit, "list");
      expose(logo, "settings");
    },
  };
};

export { badgeSlice };
