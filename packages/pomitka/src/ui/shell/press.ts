import { DOC } from "../../core/doc";

const RELEASE = ["pointerup", "pointercancel"] as const;

const press = (event: PointerEvent, selector: string): void => {
  const node =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>(selector)
      : null;

  if (
    node === null ||
    event.button !== 0 ||
    !event.isPrimary ||
    node.dataset.pressed !== undefined ||
    node.matches(":disabled")
  ) {
    return;
  }

  node.dataset.pressed = "";

  const release = (): void => {
    delete node.dataset.pressed;
    node.removeEventListener("pointerleave", release);

    for (const type of RELEASE) {
      DOC.removeEventListener(document, type, release, true);
    }
  };

  node.addEventListener("pointerleave", release);

  for (const type of RELEASE) {
    DOC.addEventListener(document, type, release, true);
  }
};

export { press };
