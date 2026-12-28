import type { RuleContext } from "../types";
import { shutBox } from "./cover";
import { wakeOnOpen } from "./opening";

const shutFor = (el: Element, ctx: RuleContext): boolean => {
  const box = shutBox(el);

  if (box !== null) {
    wakeOnOpen(ctx, box, el);
  }

  return box !== null;
};

export { shutFor };
