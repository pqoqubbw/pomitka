import type { Slice, SliceFactory } from "../shell/types";

const badgeSlice: SliceFactory = (): Slice => ({ id: "badge" });

export { badgeSlice };
