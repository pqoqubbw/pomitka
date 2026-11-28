import type { Slice, SliceFactory } from "../shell/types";

const chipsSlice: SliceFactory = (): Slice => ({ id: "chips" });

export { chipsSlice };
