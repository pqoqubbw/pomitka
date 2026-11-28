import type { Instance } from "../../instance";
import type { Findings } from "../findings";
import type { GroupId } from "../groups";
import type { Theme } from "../tokens";
import type { Build } from "./region";

type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

type SlotId = "badge" | "panel" | "card";

type PanelId = "none" | "list" | "settings";

type SliceId = "badge" | "list" | "card" | "settings";

type CardFrom = "canvas" | "list";

type View = {
  readonly theme: Theme;
  readonly rings: boolean;
  readonly off: ReadonlySet<GroupId>;
  readonly corner: Corner;
  readonly picked: Element | null;
  readonly card: Element | null;
  readonly halo: readonly Element[];
};

type CardOpen = {
  readonly key?: string;
  readonly rule?: string;
  readonly from?: CardFrom;
  readonly focus?: boolean;
};

type CardAt = {
  readonly el: Element;
  readonly key: string | null;
  readonly rule: string | null;
  readonly from: CardFrom;
};

type Ctx = {
  readonly instance: Instance;
  readonly levelLocked: boolean;
  readonly view: () => View;
  readonly setView: (patch: Partial<View>) => void;
  readonly data: () => Findings;
  readonly keyed: () => boolean;
  readonly schedule: () => void;
  readonly region: (slot: SlotId, sig: string, build: Build) => boolean;
  readonly open: () => PanelId;
  readonly panel: () => HTMLElement | null;
  readonly setOpen: (next: PanelId, from?: HTMLElement | null) => void;
  readonly card: () => CardAt | null;
  readonly openCard: (el: Element, options?: CardOpen) => void;
  readonly closeCard: () => boolean;
  readonly swapNext: () => void;
  readonly focusSoon: (key: string) => void;
  readonly focusFirst: (scope: Element) => void;
  readonly copy: (text: string, id: string) => void;
  readonly copied: (id: string) => boolean;
  readonly announce: (text: string) => void;
  readonly still: () => void;
  readonly reveal: (el: Element) => void;
  readonly boxOf: (el: Element) => DOMRect | null;
  readonly snap: (value: number) => number;
  readonly hide: () => void;
};

type Painted = boolean | "instant";

type Action = (node: HTMLElement, event: Event) => void;

type Slice = {
  readonly id: SliceId;
  readonly actions?: Readonly<Record<string, Action>>;
  readonly paint?: () => Painted;
  readonly key?: (event: KeyboardEvent, node: HTMLElement) => boolean;
  readonly menu?: (event: MouseEvent, node: HTMLElement) => boolean;
  readonly hover?: (node: HTMLElement | null) => void;
  readonly focus?: (node: HTMLElement) => void;
  readonly opened?: (panel: PanelId) => void;
  readonly destroy?: () => void;
};

type SliceFactory = (ctx: Ctx) => Slice;

export type {
  Action,
  CardAt,
  CardFrom,
  CardOpen,
  Corner,
  Ctx,
  PanelId,
  Painted,
  Slice,
  SliceFactory,
  SliceId,
  SlotId,
  View,
};
