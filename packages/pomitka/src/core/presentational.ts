import { roleOf } from "./aria";

const PRESENTATIONAL_CHILDREN: ReadonlySet<string> = new Set(
  "button checkbox img meter menuitemcheckbox menuitemradio option progressbar radio scrollbar separator slider switch tab".split(
    " "
  )
);

const inPresentationalChildren = (el: Element): boolean => {
  for (
    let parent = el.parentElement;
    parent !== null;
    parent = parent.parentElement
  ) {
    if (PRESENTATIONAL_CHILDREN.has(roleOf(parent))) {
      return true;
    }
  }

  return false;
};

export { inPresentationalChildren };
