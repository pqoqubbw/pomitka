import type { RuleContext } from "../types";
import { prepareCover } from "./cover";
import { prepareCss } from "./css-index";

const prepareCssAndCover = function* prepareCssAndCover(
  ctx: RuleContext
): Generator<undefined, () => void, undefined> {
  const css = yield* prepareCss(ctx);
  const cover = yield* prepareCover(ctx);

  return () => {
    css();
    cover();
  };
};

export { prepareCssAndCover };
