import { hasPrefix } from "./native";

const FIELDS: ReadonlySet<string> = new Set(
  (
    "name honorific-prefix given-name additional-name family-name honorific-suffix nickname username " +
    "new-password current-password one-time-code organization-title organization street-address " +
    "address-line1 address-line2 address-line3 address-level4 address-level3 address-level2 address-level1 " +
    "country country-name postal-code cc-name cc-given-name cc-additional-name cc-family-name cc-number " +
    "cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency transaction-amount language bday " +
    "bday-day bday-month bday-year sex url photo"
  ).split(" ")
);

const CONTACT_FIELDS: ReadonlySet<string> = new Set(
  "tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix tel-extension email impp".split(
    " "
  )
);

const MODES: ReadonlySet<string> = new Set(["shipping", "billing"]);

const CONTACTS: ReadonlySet<string> = new Set([
  "home",
  "work",
  "mobile",
  "fax",
  "pager",
]);

const SWITCHES: ReadonlySet<string> = new Set(["on", "off"]);

const WEBAUTHN = "webauthn";

const SECTION = "section-";

const isField = (token: string): boolean =>
  FIELDS.has(token) || CONTACT_FIELDS.has(token);

const grammarProblem = (tokens: readonly string[]): string | null => {
  let index = 0;
  const at = (): string => tokens[index] ?? "";

  if (hasPrefix(at(), SECTION)) {
    index += 1;
  }

  if (MODES.has(at())) {
    index += 1;
  }

  const contact = CONTACTS.has(at());

  if (contact) {
    index += 1;
  }

  const field = at();
  const fieldOk = contact ? CONTACT_FIELDS.has(field) : isField(field);

  if (fieldOk) {
    index += 1;

    if (at() === WEBAUTHN) {
      index += 1;
    }

    if (index === tokens.length) {
      return null;
    }
  }

  const fields = tokens.filter(isField);

  if (fields.length > 1) {
    return `two field names: ${fields.join(", ")}`;
  }

  if (tokens.some((token) => SWITCHES.has(token))) {
    return "on and off cannot be combined with other tokens";
  }

  if (tokens.includes(WEBAUTHN) && fields.length === 0) {
    return "webauthn needs a field name before it";
  }

  if (tokens.includes(WEBAUTHN) && tokens.at(-1) !== WEBAUTHN) {
    return "webauthn must come last";
  }

  const sectionAt = tokens.findIndex((token) => hasPrefix(token, SECTION));

  if (sectionAt > 0) {
    return "section- must come first";
  }

  const [only = ""] = fields;
  const qualifier = tokens.find((token) => CONTACTS.has(token));

  if (qualifier !== undefined && FIELDS.has(only)) {
    return `${qualifier} only works with tel, email and impp`;
  }

  return "tokens are in the wrong order";
};

const autofillField = (raw: string): string | null => {
  const tokens = raw.trim().toLowerCase().split(/\s+/u);

  return grammarProblem(tokens) === null
    ? (tokens.find(isField) ?? null)
    : null;
};

export {
  autofillField,
  CONTACT_FIELDS,
  CONTACTS,
  FIELDS,
  grammarProblem,
  isField,
  MODES,
  SECTION,
  SWITCHES,
  WEBAUTHN,
};
