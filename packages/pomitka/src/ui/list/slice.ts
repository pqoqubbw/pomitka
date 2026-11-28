import type { Slice, SliceFactory } from "../shell/types";

const listSlice: SliceFactory = (): Slice => ({ id: "list" });

export { listSlice };
