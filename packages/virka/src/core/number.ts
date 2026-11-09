const LEADING_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;

const leadingNumber = (value: string): number =>
  Number(LEADING_NUMBER.exec(value.trim())?.[0] ?? Number.NaN);

export { leadingNumber };
