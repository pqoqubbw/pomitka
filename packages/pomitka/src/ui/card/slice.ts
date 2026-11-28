import type { Slice, SliceFactory } from "../shell/types";

const cardSlice: SliceFactory = (): Slice => ({ id: "card" });

export { cardSlice };
