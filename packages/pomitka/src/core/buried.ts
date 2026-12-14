import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { recheckLater } from "./later";

type Covers = {
  observer: MutationObserver;
  covers: Map<WeakRef<Element>, Set<WeakRef<Element>>>;
};

const OPTIONS: MutationObserverInit = {
  attributeFilter: ["class", "style", "hidden", "open"],
  attributes: true,
  childList: true,
  subtree: true,
};

const WATCHED = new WeakMap<RuleContext, Covers>();

const touches = (records: readonly MutationRecord[], cover: Element) =>
  !cover.isConnected ||
  records.some(
    (record) =>
      record.target === cover ||
      (record.type === "attributes" && record.target.contains(cover))
  );

const release = (ctx: RuleContext, records: readonly MutationRecord[]) => {
  const watched = WATCHED.get(ctx);

  if (watched === undefined) {
    return;
  }

  for (const [ref, texts] of watched.covers) {
    const cover = ref.deref();

    if (cover === undefined || touches(records, cover)) {
      watched.covers.delete(ref);

      for (const text of texts) {
        const el = text.deref();

        if (el !== undefined) {
          recheckLater(ctx, 0, el);
        }
      }
    }
  }

  if (watched.covers.size === 0) {
    watched.observer.disconnect();
    WATCHED.delete(ctx);
  }
};

const watchBuried = (ctx: RuleContext, cover: Element, el: Element): void => {
  let watched = WATCHED.get(ctx);

  if (watched === undefined) {
    const observer = new MutationObserver((records) => {
      try {
        release(ctx, records);
      } catch {
        observer.disconnect();
        WATCHED.delete(ctx);
      }
    });

    observer.observe(DOC.documentElement(cover.ownerDocument), OPTIONS);
    watched = { covers: new Map(), observer };
    WATCHED.set(ctx, watched);
  }

  for (const [ref, texts] of watched.covers) {
    if (ref.deref() === cover) {
      texts.add(new WeakRef(el));

      return;
    }
  }

  watched.covers.set(new WeakRef(cover), new Set([new WeakRef(el)]));
};

export { watchBuried };
