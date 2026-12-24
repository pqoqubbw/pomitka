const STEP = 0.001;

let last = 0;

const tick = (): number => {
  last = Math.max(last + STEP, performance.now());

  return last;
};

export { tick };
