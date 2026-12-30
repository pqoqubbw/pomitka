import { accessibleName } from "../core/accname";
import { describe, isRendered, isUnexposed } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, parentOf, domIdOf } from "../core/el";
import { lazy } from "../core/lazy";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

type Purpose = { token: string; pattern: () => RegExp; strong: boolean };

const RULE_ID = "autocomplete-missing";

const word = (body: string): (() => RegExp) =>
  lazy(
    () => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, "u")
  );

const PURPOSES: readonly Purpose[] = [
  {
    pattern: word(
      "e-?mail|email address|correo(?: electrónico)?|courriel|адреса електронної пошти|електронна пошта|электронная почта|e-mail-adresse"
    ),
    strong: true,
    token: "email",
  },
  {
    pattern: word(
      "phone(?: number)?|telephone|mobile(?: number)?|cell(?: phone)?|telefon(?:nummer)?|teléfono|téléphone|телефон|номер телефону|номер телефона"
    ),
    strong: true,
    token: "tel",
  },
  {
    pattern: word(
      "first name|given name|forename|vorname|prénom|nombre de pila|ім['’ʼ]я|имя"
    ),
    strong: true,
    token: "given-name",
  },
  {
    pattern: word(
      "last name|surname|family name|nachname|nom de famille|apellidos?|прізвище|фамилия"
    ),
    strong: true,
    token: "family-name",
  },
  {
    pattern: word(
      "full name|your name|vollständiger name|nom complet|nombre completo|повне ім['’ʼ]я|полное имя|піб|фио"
    ),
    strong: true,
    token: "name",
  },
  {
    pattern: word(
      "name on card|cardholder(?: name)?|card holder|karteninhaber|titular de la tarjeta|titulaire de la carte"
    ),
    strong: true,
    token: "cc-name",
  },
  {
    pattern: word(
      "card number|credit card(?: number)?|debit card number|kartennummer|numéro de carte|número de (?:la )?tarjeta|номер картки|номер карты"
    ),
    strong: true,
    token: "cc-number",
  },
  {
    pattern: word("cvc|cvv|cvc2|cvv2|security code|card verification"),
    strong: true,
    token: "cc-csc",
  },
  {
    pattern: word(
      "expiry(?: date)?|expiration(?: date)?|mm ?/ ?yy|gültig bis|date d['’]expiration|fecha de vencimiento|термін дії|срок действия"
    ),
    strong: true,
    token: "cc-exp",
  },
  {
    pattern: word(
      "date of birth|birth ?date|birthday|geburtsdatum|date de naissance|fecha de nacimiento|дата народження|дата рождения"
    ),
    strong: true,
    token: "bday",
  },
  {
    pattern: word("user ?name|benutzername|nom d['’]utilisateur|логін|логин"),
    strong: true,
    token: "username",
  },
  {
    pattern: word("name|nom|nombre|ім['’ʼ]я|имя"),
    strong: false,
    token: "name",
  },
  {
    pattern: word(
      "street(?: address)?|address(?: line)? ?1?|straße|strasse|adresse|dirección|адреса|адрес|вулиця|улица"
    ),
    strong: false,
    token: "street-address",
  },
  {
    pattern: word("city|town|stadt|ort|ville|ciudad|місто|город"),
    strong: false,
    token: "address-level2",
  },
  {
    pattern: word(
      "zip(?: ?code)?|postal ?code|post ?code|plz|postleitzahl|code postal|código postal|поштовий індекс|почтовый индекс|індекс|индекс"
    ),
    strong: false,
    token: "postal-code",
  },
  {
    pattern: word("country|land|pays|país|країна|страна"),
    strong: false,
    token: "country",
  },
];

const PHONE = word(
  "phone|telephone|mobile|cell|tel|telefon(?:nummer)?|teléfono|téléphone|телефон"
);

const OTHERS = word(
  "friends?|recipients?|receivers?|invite(?:e|es)?|inviting|colleagues?|teammates?|team members?|members?|guests?|referrals?|referee|their|emergency|contact person|child|children|patient|beneficiary|company|organi[sz]ation|business|project|team|workspace|product|file|search|find|filter|coupon|promo|gift|qty|quantity|quantities"
);

const ADDRESS_LIKE = word("e-?mail|ip|web|wallet|url|website|server|mac");

const TEXT_TYPES: ReadonlySet<string> = new Set([
  "",
  "date",
  "email",
  "month",
  "number",
  "tel",
  "text",
]);

const TYPE_PURPOSES: ReadonlyMap<string, string> = new Map([
  ["email", "email"],
  ["tel", "tel"],
]);

const SHORTEST_PHONE = 6;

const PRESSED =
  'a, button, [role~="button" i], input[type="button" i], input[type="submit" i]';

const PLUS = /^[+\uFF0B]$/u;

const MINUS = /^[-\u2010-\u2013\u2212]$/u;

const CAMEL = /(?<lower>\p{Ll})(?<upper>\p{Lu})/gu;

const SEPARATORS = /[-_.[\]]+/gu;

const DIGITS = /\d+/gu;

const SEARCH =
  'search, [role~="search" i], [role~="combobox" i], [role~="searchbox" i]';

const FIELDS = "input, select, textarea";

const spaced = (text: string): string =>
  text
    .replace(CAMEL, "$<lower> $<upper>")
    .replace(SEPARATORS, " ")
    .toLowerCase();

const typeOf = (el: Element): string | null => {
  if (el.localName === "input") {
    const type = (attrOf(el, "type") ?? "").trim().toLowerCase();

    return TEXT_TYPES.has(type) ? type : null;
  }

  return el.localName === "select" || el.localName === "textarea"
    ? el.localName
    : null;
};

const labelOf = (el: Element): string =>
  [
    accessibleName(el).name,
    attrOf(el, "placeholder") ?? "",
    spaced(attrOf(el, "name") ?? ""),
    spaced(domIdOf(el)),
  ]
    .join(" | ")
    .toLowerCase();

const signOf = (el: Element): string =>
  (el.localName === "input"
    ? (attrOf(el, "value") ?? "")
    : (el.textContent ?? "")
  ).trim();

const stepped = (el: Element): boolean => {
  const around = parentOf(parentOf(el) ?? el);
  const signs = [...(around?.querySelectorAll(PRESSED) ?? [])].map(signOf);
  const fields = [...(around?.querySelectorAll(FIELDS) ?? [])].filter(
    (field) => typeOf(field) !== null
  );

  return (
    fields.length === 1 &&
    signs.some((sign) => PLUS.test(sign)) &&
    signs.some((sign) => MINUS.test(sign))
  );
};

const longestOf = (el: Element): number =>
  Number(attrOf(el, "maxlength") ?? Number.NaN);

const countsThings = (el: Element, label: string): boolean => {
  const longest = longestOf(el);

  if (!(longest > 0 && longest < SHORTEST_PHONE) && !stepped(el)) {
    return false;
  }

  const group =
    closestOf(el, "fieldset")?.querySelector("legend")?.textContent ?? "";

  return !PHONE().test(
    `${label} | ${group.toLowerCase()}`.replace(DIGITS, " ")
  );
};

const purposeOf = (el: Element, type: string): Purpose | null => {
  const label = labelOf(el);

  if (OTHERS().test(label)) {
    return null;
  }

  const known = TYPE_PURPOSES.get(type);

  if (known === "tel" && longestOf(el) === 1) {
    return null;
  }

  if (known !== undefined && !(known === "tel" && countsThings(el, label))) {
    return { pattern: OTHERS, strong: true, token: known };
  }

  for (const purpose of PURPOSES) {
    if (
      purpose.pattern().test(label) &&
      !(purpose.token === "street-address" && ADDRESS_LIKE().test(label))
    ) {
      return purpose;
    }
  }

  return null;
};

const bare = (el: Element): boolean =>
  !hasAttrOf(el, "autocomplete") &&
  !hasAttrOf(el, "readonly") &&
  !hasAttrOf(el, "disabled") &&
  (attrOf(el, "tabindex")?.trim() ?? "") !== "-1" &&
  closestOf(el, SEARCH) === null;

const hasPartner = (el: Element): boolean => {
  const form = closestOf(el, "form");

  if (form === null) {
    return false;
  }

  for (const other of form.querySelectorAll(FIELDS)) {
    const type = other === el ? null : typeOf(other);

    if (type !== null && purposeOf(other, type) !== null) {
      return true;
    }
  }

  return false;
};

const check = (el: Element): Finding | null => {
  const type = typeOf(el);

  if (type === null || !bare(el) || isUnexposed(el) || !isRendered(el)) {
    return null;
  }

  const purpose = purposeOf(el, type);

  if (purpose === null || (!purpose.strong && !hasPartner(el))) {
    return null;
  }

  return {
    data: {
      from: TYPE_PURPOSES.has(type) ? "type" : "label",
      token: purpose.token,
      where: describe(el),
    },
    reason:
      "the label suggests the person's own data, but the field may ask about someone else",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `needs autocomplete="${String(issue.data?.token)}"`;

const card = (issue: Issue): CardCopy => ({
  line:
    issue.data?.from === "type"
      ? "Its type asks for the user's own data"
      : "Label asks for the user's own data",
  sheet: [
    code("+", `autocomplete="${String(issue.data?.token)}"`),
    note("skip if it's someone else's"),
  ],
});

const value = (issue: Issue): string => String(issue.data?.token);

const fix = (issue: Issue): Fix => ({
  code: `autocomplete="${String(issue.data?.token)}"`,
  text: "add autocomplete so browsers can fill the field in",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.where)],
    ["looks like", String(issue.data?.token)],
    ["autocomplete", "missing"],
  ],
});

const autocompleteMissing: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Autocomplete?",
    family: "forms",
    gate: { tags: ["input", "select", "textarea"] },
    help: "people with memory or motor impairments rely on autofill to enter their own name, email and address.",
    id: RULE_ID,
    label: "autocomplete missing",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "field for the person's own data has no autocomplete",
    wcag: "1.3.5",
  },
  scope: "element",
  value,
};

export { autocompleteMissing };
