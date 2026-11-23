import { attrOf } from "./el";

const TAG_LEVEL = /^h(?<level>[1-6])$/u;

const ARIA_LEVEL = /^[1-9]\d*$/u;

const DEFAULT_LEVEL = 2;

const MAX_TAG_LEVEL = 6;

const levelOf = (el: Element): number => {
  const aria = attrOf(el, "aria-level")?.trim() ?? "";

  if (ARIA_LEVEL.test(aria)) {
    return Number(aria);
  }

  const tag = TAG_LEVEL.exec(el.localName);

  return tag?.groups ? Number(tag.groups.level) : DEFAULT_LEVEL;
};

export { MAX_TAG_LEVEL, levelOf };
