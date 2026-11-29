import { h } from "../dom";
import type { Findings } from "../findings";
import { svgOf } from "../glyph";
import { ICON_MARK } from "../icon-data";
import { countText } from "../kit/count";
import { BADGE, SLOT } from "../metrics";
import { moving } from "../motion";
import { CORNERS, neighbour } from "../shell/corner";
import { PANEL_ID } from "../shell/panel-id";
import type { PanelId, Slice, SliceFactory } from "../shell/types";
import { TIER, TIERS } from "../tiers";
import type { TierId } from "../tiers";
import { SLOT_LINE, SLOT_RADIUS } from "./css";
import { createDrag } from "./drag";
import { createPill } from "./pill";

const DASHES = 16;
const DASH = 3;
const ARROWS: ReadonlySet<string> = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
]);

const markOf = (): SVGSVGElement => {
  const svg = svgOf("svg", {
    "aria-hidden": "true",
    class: "b-mark",
    height: String(BADGE),
    viewBox: ICON_MARK.box.join(" "),
    width: String(BADGE),
  });

  svg.append(svgOf("path", { d: ICON_MARK.parts[0]?.[2] ?? "" }));

  return svg;
};

const dashOf = (): SVGSVGElement => {
  const inset = SLOT_LINE / 2;
  const side = SLOT - SLOT_LINE;
  const radius = SLOT_RADIUS - inset;
  const straight = side - radius * 2;
  const gap = (straight * 4 + Math.PI * radius * 2) / DASHES - DASH;
  const svg = svgOf("svg", {
    class: "b-dash",
    height: String(SLOT),
    viewBox: `0 0 ${SLOT} ${SLOT}`,
    width: String(SLOT),
  });

  svg.append(
    svgOf("rect", {
      height: String(side),
      rx: String(radius),
      "stroke-dasharray": `${DASH} ${gap.toFixed(3)}`,
      "stroke-dashoffset": String(-straight / 2),
      width: String(side),
      x: String(inset),
      y: String(inset),
    })
  );

  return svg;
};

const labelOf = (data: Findings, first: boolean): string => {
  if (first) {
    return "pomitka, checking";
  }

  const counts = TIERS.filter((tier) => data.tiers[tier].count > 0).map(
    (tier) => `${data.tiers[tier].count} ${TIER[tier].phrase}`
  );

  if (counts.length > 0) {
    return `pomitka, ${counts.join(", ")}`;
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
  const slots = CORNERS.map((corner) =>
    h("div", { class: "b-slot", "data-corner": corner }, dashOf())
  );
  const root = h(
    "div",
    { class: "b-root", "data-slice": "badge" },
    h("div", { "aria-hidden": "true", class: "b-slots" }, ...slots),
    badge
  );

  let shown: TierId | null = null;

  const drag = createDrag({
    aim: (corner) => {
      for (const slot of slots) {
        slot.toggleAttribute("data-lit", slot.dataset.corner === corner);
      }
    },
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

      pill.set(
        worst === null
          ? null
          : { text: countText(data.tiers[worst].count), tier: worst },
        ctx.keyed()
      );

      const label = labelOf(data, first);

      setAttr(pill.hit, "aria-label", label);

      setAttr(
        logo,
        "aria-label",
        worst === null ? `${label}, settings` : "pomitka settings"
      );

      expose(pill.hit, "list");
      expose(logo, "settings");

      return false;
    },
  };
};

export { badgeSlice };
