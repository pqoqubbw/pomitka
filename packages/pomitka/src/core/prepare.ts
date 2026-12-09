import type { RuleContext } from "../types";
import { prepareCover } from "./cover";
import { prepareCss } from "./css-index";
import { readImages } from "./pixels";

const prepareCssAndCover = function* prepareCssAndCover(
  ctx: RuleContext
): Generator<Promise<void> | undefined, () => void, undefined> {
  const css = yield* prepareCss(ctx);
  const cover = yield* prepareCover(ctx);

  yield* readImages(ctx);

  return () => {
    css();
    cover();
  };
};

export { prepareCssAndCover };
