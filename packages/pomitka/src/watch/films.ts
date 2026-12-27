type Films = { stop: () => void; watch: (el: Element) => void };

type Size = { left: number; size: string; source: string };

const CHANGES = 4;

const sourceOf = (el: Element): string =>
  el instanceof HTMLVideoElement ? `${el.currentSrc} ${el.poster}` : "";

const sizeOf = (el: Element): string => `${el.clientWidth} ${el.clientHeight}`;

const watchFilms = (onSize: (el: Element) => void): Films => {
  const sizes = new WeakMap<Element, Size>();

  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const known = sizes.get(target);
      const size = sizeOf(target);
      const source = sourceOf(target);
      const left = known?.source === source ? known.left : CHANGES;
      const changed = known !== undefined && known.size !== size && left > 0;

      sizes.set(target, { left: changed ? left - 1 : left, size, source });

      if (changed) {
        onSize(target);
      }
    }
  });

  return {
    stop: () => {
      observer.disconnect();
    },
    watch: (el) => {
      if (el.localName === "video" && !sizes.has(el)) {
        sizes.set(el, {
          left: CHANGES,
          size: sizeOf(el),
          source: sourceOf(el),
        });

        observer.observe(el);
      }
    },
  };
};

export { watchFilms };
