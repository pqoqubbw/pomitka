import type { Slice, SliceFactory } from "../shell/types";

const settingsSlice: SliceFactory = (): Slice => ({ id: "settings" });

export { settingsSlice };
