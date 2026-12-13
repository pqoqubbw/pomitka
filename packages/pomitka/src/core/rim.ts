const RIM = 2;

const RIM_GAIN = 2;

const RIM_REACH = 3;

const rimWeight = (sigma: number, rooms: readonly number[]): number => {
  let weight = 0;

  for (const room of rooms) {
    if (room < sigma * RIM_REACH) {
      weight +=
        room < RIM + 1
          ? 1
          : (RIM_GAIN / sigma) * Math.exp(-(room * room) / (2 * sigma * sigma));
    }
  }

  return Math.min(weight, 1);
};

export { RIM, rimWeight };
