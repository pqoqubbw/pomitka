const LEADING_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;

const NUMBER_CAP = 512;

const numbers = new Map<string, number>();

const leadingNumber = (value: string): number => {
  const known = numbers.get(value);

  if (known !== undefined) {
    return known;
  }

  if (numbers.size >= NUMBER_CAP) {
    numbers.clear();
  }

  const parsed = Number(LEADING_NUMBER.exec(value.trim())?.[0] ?? Number.NaN);

  numbers.set(value, parsed);

  return parsed;
};

const erf = (x: number): number => {
  const t = 1 / (1 + 0.3275911 * x);

  return (
    1 -
    t *
      (0.254829592 +
        t *
          (-0.284496736 +
            t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
      Math.exp(-x * x)
  );
};

const pixelsOf = (value: string): number => {
  const parsed = leadingNumber(value);

  return Number.isFinite(parsed) ? parsed : 0;
};

const MS_PER_SECOND = 1000;

const wholeSeconds = (ms: number): number => Math.round(ms / MS_PER_SECOND);

export { erf, leadingNumber, pixelsOf, wholeSeconds };
