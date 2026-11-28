import { badgeSlice } from "./badge/slice";
import { cardSlice } from "./card/slice";
import { chipsSlice } from "./chips/slice";
import { listSlice } from "./list/slice";
import { settingsSlice } from "./settings/slice";
import type { SliceFactory } from "./shell/types";

const SLICES: readonly SliceFactory[] = [
  badgeSlice,
  listSlice,
  settingsSlice,
  cardSlice,
  chipsSlice,
];

export { SLICES };
