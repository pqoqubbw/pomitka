import { DOC } from "./doc";
import { isUnexposed } from "./dom";
import { HUMAN_TEXT } from "./keywords";

const SHUT = '[inert], [aria-hidden="true" i]';

const PAINTED = { opacityProperty: true, visibilityProperty: true };

const HALF = 0.5;

const mostlyShut = (): boolean => {
  const body = DOC.body(document);

  if (body === null || DOC.querySelector(document, SHUT) === null) {
    return false;
  }

  const walker = DOC.createTreeWalker(document, body, NodeFilter.SHOW_TEXT);
  let all = 0;
  let shut = 0;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = node.parentElement;
    const text = node.textContent?.trim() ?? "";

    if (
      holder !== null &&
      HUMAN_TEXT.test(text) &&
      holder.checkVisibility(PAINTED)
    ) {
      all += text.length;
      shut += isUnexposed(holder) ? text.length : 0;
    }
  }

  return shut > all * HALF;
};

export { mostlyShut };
