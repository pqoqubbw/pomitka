import { roleOf } from "./aria";
import { parentOf } from "./el";

const PRESENTATIONAL_CHILDREN: ReadonlySet<string> = new Set(
  "button checkbox img meter menuitemcheckbox menuitemradio option progressbar radio scrollbar separator slider switch tab".split(
    " "
  )
);

const inPresentationalChildren = (el: Element): boolean => {
  for (let parent = parentOf(el); parent !== null; parent = parentOf(parent)) {
    if (PRESENTATIONAL_CHILDREN.has(roleOf(parent))) {
      return true;
    }
  }

  return false;
};

export { PRESENTATIONAL_CHILDREN, inPresentationalChildren };
