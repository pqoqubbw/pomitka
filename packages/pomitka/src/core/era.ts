import type { RuleContext } from "../types";

const newEra = (): object => ({});

const eraOf = (ctx: RuleContext): object =>
  ctx.world?.era() ?? ctx.slice("era", newEra);

export { eraOf };
