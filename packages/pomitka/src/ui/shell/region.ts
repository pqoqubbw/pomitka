import { morphInto } from "../reconcile";
import { enter, keyOf, leave, reviveAll, twinOf } from "./presence";

type Build = () => readonly (HTMLElement | null)[];

type Exit = { readonly into: HTMLElement; readonly gone?: () => void };

const NOTHING = (): void => undefined;

type RegionOptions<S extends string> = {
  readonly slots: Readonly<Record<S, HTMLElement>>;
  readonly exits: Readonly<Partial<Record<S, Exit>>>;
  readonly force: () => boolean;
  readonly keyed: () => boolean;
  readonly arrive?: (slot: S, node: HTMLElement) => void;
};

type Regions<S extends string> = {
  readonly region: (slot: S, sig: string, build: Build) => boolean;
  readonly forget: (slot: S) => void;
};

const createRegions = <S extends string>(
  options: RegionOptions<S>
): Regions<S> => {
  const sigs = new Map<S, string>();

  const region = (slot: S, sig: string, build: Build): boolean => {
    if (!options.force() && sigs.get(slot) === sig) {
      return false;
    }

    sigs.set(slot, sig);

    const next = build().filter((node): node is HTMLElement => node !== null);
    const exit = options.exits[slot];
    const host = options.slots[slot];
    const old = host.firstElementChild;
    const [first] = next;
    const fresh = exit !== undefined && !(old instanceof HTMLElement);
    const twin = fresh ? twinOf(exit.into, first) : undefined;
    const revived = reviveAll(twin ? [...next, twin] : next);

    if (twin) {
      host.append(twin);
    }

    if (
      exit !== undefined &&
      old instanceof HTMLElement &&
      keyOf(old) !== keyOf(first ?? null)
    ) {
      if (first) {
        old.remove();
      } else {
        leave(old, exit.into, options.keyed(), exit.gone ?? NOTHING);
      }
    }

    morphInto(host, next);

    const arrived = twin ?? first;

    if (fresh && arrived) {
      options.arrive?.(slot, arrived);

      if (!options.keyed()) {
        enter(arrived, revived.get(arrived) ?? null);
      }
    }

    return true;
  };

  const forget = (slot: S): void => {
    sigs.delete(slot);
  };

  return { forget, region };
};

export type { Build, Exit, Regions };
export { createRegions };
