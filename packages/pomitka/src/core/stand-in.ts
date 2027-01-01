import { isInvisible, tagOf, visuallyHidden } from "./dom";
import { nextSiblingOf, previousSiblingOf, upOf } from "./el";

const standInOf = (input: Element): Element | null => {
  let anchor = input;
  const parent = upOf(input);

  if (
    parent !== null &&
    previousSiblingOf(input) === null &&
    nextSiblingOf(input) === null &&
    visuallyHidden(parent)
  ) {
    anchor = parent;
  } else if (!visuallyHidden(input)) {
    return null;
  }

  const visual = nextSiblingOf(anchor);

  return visual === null ||
    isInvisible(visual) ||
    visuallyHidden(visual) ||
    tagOf(visual) === "input"
    ? null
    : visual;
};

export { standInOf };
