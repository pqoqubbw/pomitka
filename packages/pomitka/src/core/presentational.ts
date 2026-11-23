import { roleOf } from "./aria";
import { flatParentOf } from "./el";

const PRESENTATIONAL_CHILDREN: ReadonlySet<string> = new Set(
  "button checkbox img meter menuitemcheckbox menuitemradio option progressbar radio scrollbar separator slider switch tab".split(
    " "
  )
);

const inPresentationalChildren = (el: Element): boolean => {
  for (
    let parent = flatParentOf(el);
    parent !== null;
    parent = flatParentOf(parent)
  ) {
    if (PRESENTATIONAL_CHILDREN.has(roleOf(parent))) {
      return true;
    }
  }

  return false;
};

export { PRESENTATIONAL_CHILDREN, inPresentationalChildren };
