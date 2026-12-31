import { DOC } from "./doc";
import { OPAQUE_OPTIONS, isUnexposed } from "./dom";
import { checkVisibilityOf } from "./el";
import { hidesPage } from "./modal";

const LAYERS =
  'dialog[open], [role="dialog" i], [role="alertdialog" i], [aria-modal="true" i]';

const pageShut = (): boolean =>
  [...DOC.querySelectorAll(document, LAYERS)].some(
    (layer) =>
      checkVisibilityOf(layer, OPAQUE_OPTIONS) &&
      !isUnexposed(layer) &&
      hidesPage([layer])
  );

export { pageShut };
