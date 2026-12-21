const SIGN_FACTOR = 0x9e_37_79_b1;

const SIGN_SHIFT = 15;

const signed = (sign: number, word: number): number => {
  const mixed = Math.imul(sign ^ word, SIGN_FACTOR);

  return mixed ^ (mixed >>> SIGN_SHIFT);
};

export { signed };
