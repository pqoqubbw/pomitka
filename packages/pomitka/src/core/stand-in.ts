import { isInvisible, tagOf, visuallyHidden } from "./dom";
import { nextSiblingOf, parentOf } from "./el";

const standInOf = (input: Element): Element | null => {
  let anchor = input;
  const parent = parentOf(input);

  if (
    parent !== null &&
    parent.childElementCount === 1 &&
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
