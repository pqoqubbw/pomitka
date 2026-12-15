const JWT = /^[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}$/u;
const PADDED = /^[\w+/-]{8,}={1,2}$/u;
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;
const HEX = /^[\da-f]{16,}$/iu;
const SEPARATOR = /[-_.~\s]/u;
const ESCAPED = /%[\da-f]{2}/giu;
const PREFIXED = /^[a-z]{2,5}_\w{20,}$/u;
const SHOUTED = /^[A-Z\d]{20,}$/u;
const LOWER_DIGITS = /^[a-z\d]{16,}$/u;
const DIGIT = /\d/gu;
const CAMEL = /[a-z][A-Z]/gu;
const DIGIT_RUN = /\d+/gu;
const MIXED_MIN = 12;
const MIXED_RUNS = 2;
const RUN_MIN = 16;
const DIGIT_SHARE = 0.3;
const CASE_FLIPS = 5;
const ESCAPES_MIN = 3;

const decoded = (part: string): string => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

const countOf = (text: string, pattern: RegExp): number =>
  text.match(pattern)?.length ?? 0;

const shaped = (text: string): boolean =>
  (LOWER_DIGITS.test(text) &&
    countOf(text, DIGIT) >= text.length * DIGIT_SHARE) ||
  (text.length >= RUN_MIN &&
    !SEPARATOR.test(text) &&
    countOf(text, CAMEL) >= CASE_FLIPS) ||
  (text.length >= MIXED_MIN &&
    /[A-Z]/u.test(text) &&
    /[a-z]/u.test(text) &&
    countOf(text, DIGIT_RUN) >= MIXED_RUNS);

const secret = (part: string): boolean => {
  const text = decoded(part);

  return (
    countOf(part, ESCAPED) >= ESCAPES_MIN ||
    [JWT, PADDED, UUID, HEX, PREFIXED, SHOUTED].some((pattern) =>
      pattern.test(text)
    ) ||
    shaped(text)
  );
};

const redact = (path: string): string =>
  path
    .split("/")
    .map((part) => (secret(part) ? ":token" : part))
    .join("/");

export { redact };
