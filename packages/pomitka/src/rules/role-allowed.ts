import { declaredRole, isValidRole, roleTokens } from "../core/aria";
import {
  describe,
  isAriaHidden,
  isFirstSummary,
  isRendered,
  tagOf,
} from "../core/dom";
import { attrOf, closestOf, closestUp, hasAttrOf, parentOf } from "../core/el";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

type Row = {
  allowed: ReadonlySet<string>;
  legacy: ReadonlySet<string>;
  stable: boolean;
};

type RowSpec = { allowed: string; legacy?: string; stable: boolean };

const RULE_ID = "role-allowed";

const HTML_NS = "http://www.w3.org/1999/xhtml";

const NON_1_2_ROLES: ReadonlySet<string> = new Set(
  "comment image mark sectionfooter sectionheader suggestion".split(" ")
);

const OUTSIDE_CORE = /^(?:doc|graphics)-/u;

const BUTTON_ROLES =
  "button checkbox combobox gridcell link menuitem menuitemcheckbox menuitemradio option radio separator slider switch tab treeitem";

const LIST_ROLES =
  "list directory group listbox menu menubar none presentation radiogroup tablist toolbar tree";

const FIELD_INPUTS: ReadonlySet<string> = new Set(
  "color date datetime-local file month password time week".split(" ")
);

const TEXT_INPUTS: ReadonlySet<string> = new Set(["email", "tel", "url"]);

const INPUT_TYPES: ReadonlySet<string> = new Set(
  "button checkbox color date datetime-local email file hidden image month number password radio range reset search submit tel text time url week".split(
    " "
  )
);

const HEADINGS: ReadonlySet<string> = new Set("h1 h2 h3 h4 h5 h6".split(" "));

const LIST_TAGS: ReadonlySet<string> = new Set(["menu", "ol", "ul"]);

const TABLE_ROLES: ReadonlySet<string> = new Set(["grid", "table", "treegrid"]);

const ROW_SPECS: Record<string, RowSpec> = {
  "a-href": {
    allowed:
      "link button checkbox menuitem menuitemcheckbox menuitemradio option radio switch tab treeitem doc-backlink doc-biblioref doc-glossref doc-noteref",
    stable: true,
  },
  article: {
    allowed: "article application document feed main none presentation region",
    stable: true,
  },
  aside: {
    allowed:
      "complementary feed none note presentation region search doc-dedication doc-example doc-footnote doc-glossary doc-pullquote doc-tip",
    stable: true,
  },
  button: { allowed: BUTTON_ROLES, stable: true },
  caption: { allowed: "caption", stable: true },
  dd: { allowed: "", legacy: "definition", stable: true },
  details: { allowed: "group", stable: true },
  dialog: { allowed: "dialog alertdialog", stable: true },
  dt: { allowed: "listitem term", stable: true },
  embed: {
    allowed: "application document img image none presentation",
    stable: true,
  },
  fieldset: { allowed: "group none presentation radiogroup", stable: true },
  figcaption: { allowed: "group none presentation", stable: true },
  footer: {
    allowed: "contentinfo generic group none presentation doc-footnote",
    stable: false,
  },
  form: { allowed: "form none presentation search", stable: true },
  header: {
    allowed: "banner generic group none presentation",
    stable: false,
  },
  heading: {
    allowed: "heading none presentation tab doc-subtitle",
    stable: true,
  },
  hr: {
    allowed: "separator none presentation doc-pagebreak",
    stable: true,
  },
  iframe: {
    allowed: "application document img image none presentation",
    stable: true,
  },
  "img-empty": { allowed: "none presentation", stable: false },
  "img-named": {
    allowed:
      "img image button checkbox link math menuitem menuitemcheckbox menuitemradio meter option progressbar radio scrollbar separator slider switch tab treeitem doc-cover",
    stable: false,
  },
  "img-unnamed": { allowed: "img image none presentation", stable: false },
  "input-button": { allowed: BUTTON_ROLES, stable: true },
  "input-checkbox": {
    allowed: "checkbox menuitemcheckbox option switch",
    stable: true,
  },
  "input-checkbox-pressed": {
    allowed: "button checkbox menuitemcheckbox option switch",
    stable: true,
  },
  "input-field": { allowed: "", stable: true },
  "input-image": {
    allowed:
      "button checkbox gridcell link menuitem menuitemcheckbox menuitemradio option radio separator slider switch tab treeitem",
    stable: true,
  },
  "input-list": { allowed: "combobox", stable: true },
  "input-number": { allowed: "spinbutton", stable: true },
  "input-radio": { allowed: "menuitemradio radio", stable: true },
  "input-range": { allowed: "slider", stable: true },
  "input-search": { allowed: "searchbox", stable: false },
  "input-submit": { allowed: BUTTON_ROLES, stable: true },
  "input-text": {
    allowed: "combobox searchbox spinbutton textbox",
    stable: true,
  },
  "input-textbox": { allowed: "textbox", stable: false },
  label: { allowed: "", stable: false },
  legend: { allowed: "", stable: true },
  li: { allowed: "listitem", stable: false },
  list: { allowed: LIST_ROLES, stable: true },
  main: { allowed: "main", stable: true },
  math: { allowed: "math", stable: true },
  meter: { allowed: "meter", stable: true },
  nav: {
    allowed:
      "navigation menu menubar none presentation tablist doc-index doc-pagelist doc-toc",
    stable: true,
  },
  optgroup: { allowed: "group", stable: true },
  option: { allowed: "option", stable: true },
  picture: { allowed: "", stable: true },
  progress: { allowed: "progressbar", stable: true },
  section: {
    allowed:
      "region generic alert alertdialog application banner complementary contentinfo dialog document feed group log main marquee navigation none note presentation search status tabpanel",
    stable: false,
  },
  "select-dropdown": { allowed: "combobox menu", stable: true },
  "select-listbox": { allowed: "listbox", stable: true },
  summary: { allowed: "", stable: false },
  "td-grid": { allowed: "gridcell", stable: false },
  "td-table": { allowed: "cell", stable: false },
  textarea: { allowed: "textbox", stable: true },
  "th-grid": {
    allowed: "columnheader gridcell rowheader",
    stable: false,
  },
  "th-table": { allowed: "cell columnheader rowheader", stable: false },
  tr: { allowed: "row", stable: false },
};

const toSet = (roles: string | undefined): ReadonlySet<string> =>
  new Set((roles ?? "").split(" ").filter((role) => role !== ""));

const ROWS: ReadonlyMap<string, Row> = new Map(
  Object.entries(ROW_SPECS).map(([key, spec]) => [
    key,
    {
      allowed: toSet(spec.allowed),
      legacy: toSet(spec.legacy),
      stable: spec.stable,
    },
  ])
);

const SIMPLE_ROWS: ReadonlyMap<string, string> = new Map([
  ["article", "article"],
  ["aside", "aside"],
  ["button", "button"],
  ["caption", "caption"],
  ["dd", "dd"],
  ["details", "details"],
  ["dialog", "dialog"],
  ["dt", "dt"],
  ["embed", "embed"],
  ["fieldset", "fieldset"],
  ["figcaption", "figcaption"],
  ["footer", "footer"],
  ["form", "form"],
  ["header", "header"],
  ["hr", "hr"],
  ["iframe", "iframe"],
  ["legend", "legend"],
  ["main", "main"],
  ["math", "math"],
  ["meter", "meter"],
  ["nav", "nav"],
  ["picture", "picture"],
  ["progress", "progress"],
  ["section", "section"],
  ["textarea", "textarea"],
]);

const REVIEW_TEXT_INPUT =
  "ARIA in HTML allows no role here, but axe and older drafts allow combobox and spinbutton";

const REVIEW_DRIFT =
  "the allowed roles for this element changed between versions of aria in html";

const REVIEW_LEGACY =
  "the 2021 aria in html allowed this role here, the current version does not";

const REVIEW_FALLBACK =
  "the role attribute lists fallback roles, and browsers differ in which one they use";

const REVIEW_OUTSIDE =
  "this role comes from a module or draft outside wai-aria 1.2";

const REVIEW_PRESENTATIONAL =
  "browsers ignore none and presentation on focusable elements, and axe allows them on disabled ones";

const PRESENTATIONAL: ReadonlySet<string> = new Set(["none", "presentation"]);

type TypedInput = Element & { list: Element | null };

type Labelish = Element & { control: Element | null };

type Sized = Element & { multiple: boolean; size: number };

const hasList = (el: Element): el is TypedInput => "list" in el;

const isLabel = (el: Element): el is Labelish => "control" in el;

const isSized = (el: Element): el is Sized => "multiple" in el && "size" in el;

const inputTypeOf = (el: Element): string => {
  const type = (attrOf(el, "type") ?? "").trim().toLowerCase();

  return INPUT_TYPES.has(type) ? type : "text";
};

const inputRow = (el: Element): string | null => {
  const type = inputTypeOf(el);

  if (type === "hidden") {
    return null;
  }

  if (FIELD_INPUTS.has(type)) {
    return "input-field";
  }

  if (type === "checkbox") {
    return hasAttrOf(el, "aria-pressed")
      ? "input-checkbox-pressed"
      : "input-checkbox";
  }

  if (type === "reset" || type === "submit") {
    return "input-submit";
  }

  const simple: Record<string, string> = {
    button: "input-button",
    image: "input-image",
    number: "input-number",
    radio: "input-radio",
    range: "input-range",
  };

  if (simple[type] !== undefined) {
    return simple[type];
  }

  if (hasAttrOf(el, "list")) {
    return hasList(el) && el.list !== null ? "input-list" : null;
  }

  if (type === "search") {
    return "input-search";
  }

  return TEXT_INPUTS.has(type) ? "input-textbox" : "input-text";
};

const imgRow = (el: Element): string => {
  const alt = attrOf(el, "alt");
  const named =
    Boolean(alt?.trim()) ||
    Boolean(attrOf(el, "aria-label")?.trim()) ||
    Boolean(attrOf(el, "aria-labelledby")?.trim()) ||
    Boolean(attrOf(el, "title")?.trim());

  if (named) {
    return "img-named";
  }

  return alt === "" ? "img-empty" : "img-unnamed";
};

const parentListed = (el: Element): boolean => {
  const parent = parentOf(el);

  if (parent === null) {
    return false;
  }

  const role = declaredRole(parent);

  return role === null
    ? LIST_TAGS.has(tagOf(parent))
    : role === "list" || role === "directory";
};

const cellRow = (el: Element, tag: string): string | null => {
  const table = closestOf(el, "table");
  const role = table === null ? null : declaredRole(table);

  if (role === null || !TABLE_ROLES.has(role)) {
    return null;
  }

  if (tag === "tr") {
    return "tr";
  }

  const kind = role === "table" ? "table" : "grid";

  return `${tag}-${kind}`;
};

const inOptionList = (el: Element): boolean => {
  const parent = parentOf(el);

  if (parent === null) {
    return false;
  }

  const holder = tagOf(parent) === "optgroup" ? parentOf(parent) : parent;

  return holder !== null && tagOf(holder) === "select";
};

const CONTEXT_ROWS: Record<string, (el: Element) => string | null> = {
  a: (el) => (hasAttrOf(el, "href") ? "a-href" : null),
  img: imgRow,
  input: inputRow,
  label: (el) => (isLabel(el) && el.control !== null ? "label" : null),
  li: (el) => (parentListed(el) ? "li" : null),
  optgroup: (el) => (parentOf(el)?.localName === "select" ? "optgroup" : null),
  option: (el) => (inOptionList(el) ? "option" : null),
  select: (el) =>
    isSized(el) && (el.multiple || el.size > 1)
      ? "select-listbox"
      : "select-dropdown",
  summary: (el) => (isFirstSummary(el) ? "summary" : null),
  td: (el) => cellRow(el, "td"),
  th: (el) => cellRow(el, "th"),
  tr: (el) => cellRow(el, "tr"),
};

const contextRow = (el: Element, tag: string): string | null =>
  CONTEXT_ROWS[tag]?.(el) ?? null;

const rowKeyOf = (el: Element): string | null => {
  const tag = tagOf(el);

  if (HEADINGS.has(tag)) {
    return "heading";
  }

  if (LIST_TAGS.has(tag)) {
    return "list";
  }

  if (tag === "button" && closestUp(el, "select") !== null) {
    return null;
  }

  return SIMPLE_ROWS.get(tag) ?? contextRow(el, tag);
};

const reasonFor = (
  row: Row,
  role: string,
  tokens: readonly string[],
  key: string
): string | null => {
  if (NON_1_2_ROLES.has(role) || OUTSIDE_CORE.test(role)) {
    return REVIEW_OUTSIDE;
  }

  if (PRESENTATIONAL.has(role)) {
    return REVIEW_PRESENTATIONAL;
  }

  if (tokens.length > 1) {
    return REVIEW_FALLBACK;
  }

  if (row.legacy.has(role)) {
    return REVIEW_LEGACY;
  }

  if (key === "input-textbox" || key === "input-search") {
    return REVIEW_TEXT_INPUT;
  }

  return row.stable ? null : REVIEW_DRIFT;
};

const check = (el: Element): Finding | null => {
  if (el.namespaceURI !== HTML_NS || tagOf(el).includes("-")) {
    return null;
  }

  const tokens = roleTokens(el);
  const role = tokens.find(isValidRole);

  if (role === undefined) {
    return null;
  }

  const key = rowKeyOf(el);
  const row = key === null ? undefined : ROWS.get(key);

  if (key === null || row === undefined || row.allowed.has(role)) {
    return null;
  }

  const shown =
    tagOf(el) === "option" || tagOf(el) === "optgroup"
      ? closestUp(el, "select")
      : el;

  if (shown === null || isAriaHidden(el) || !isRendered(shown)) {
    return null;
  }

  const tag = tagOf(el);
  const data = {
    allowed: [...row.allowed].join(", "),
    role,
    tag: tag === "input" ? `input type=${inputTypeOf(el)}` : tag,
  };
  const reason = reasonFor(row, role, tokens, key);

  return reason === null
    ? { data, rule: RULE_ID, tier: "certain" }
    : { data, reason, rule: RULE_ID, tier: "review" };
};

const FIELD_ROLES: ReadonlySet<string> = new Set(
  "combobox searchbox spinbutton textbox".split(" ")
);

const NOTE_WIDTH = 32;

const NOTE_LINES = 3;

const INPUT_TAG = /^input type=(?<type>\S+)$/u;

const headline = (issue: Issue): string =>
  `role ${issue.data?.role} not allowed`;

const nounOf = (tag: string): string => {
  const type = INPUT_TAG.exec(tag)?.groups?.type;

  return type === undefined
    ? `<${tag}> elements`
    : `${type.charAt(0).toUpperCase()}${type.slice(1)} inputs`;
};

const takesOf = (allowed: readonly string[]): string => {
  if (allowed.length === 0) {
    return "no role";
  }

  if (allowed.length === 1) {
    return `role ${allowed[0]} only`;
  }

  return allowed.every((role) => FIELD_ROLES.has(role))
    ? "field roles only"
    : "other roles only";
};

const wrapNotes = (roles: readonly string[]): SheetRow[] => {
  const lines: string[] = [];
  let line = "or";

  for (const [index, role] of roles.entries()) {
    const word = `${role}${index < roles.length - 1 ? "," : ""}`;

    if (`${line} ${word}`.length > NOTE_WIDTH) {
      lines.push(line);
      line = `  ${word}`;
    } else {
      line = `${line} ${word}`;
    }
  }

  lines.push(line);

  const shown = lines.slice(0, NOTE_LINES);

  if (lines.length > NOTE_LINES) {
    shown[NOTE_LINES - 1] = `${shown[NOTE_LINES - 1]} …`;
  }

  return shown.map((text) => ({ kind: "note", text }));
};

const card = (issue: Issue): CardCopy => {
  const allowed = String(issue.data?.allowed ?? "")
    .split(", ")
    .filter((role) => role !== "");

  return {
    line: `${nounOf(String(issue.data?.tag))} take ${takesOf(allowed)}`,
    sheet: [
      { kind: "code", sign: "", text: `role="${issue.data?.role}"` },
      ...(allowed.length === 0
        ? [{ kind: "note", text: "remove the role" } as const]
        : wrapNotes(allowed)),
    ],
  };
};

const value = (issue: Issue): string => `role="${issue.data?.role}"`;

const fix = (issue: Issue): Fix => {
  const allowed = String(issue.data?.allowed ?? "");

  return allowed === ""
    ? { text: `remove the role, ${issue.data?.tag} takes no role` }
    : {
        text: `use an element made for role ${issue.data?.role}, or one of the roles ${issue.data?.tag} allows`,
      };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `role="${issue.data?.role}"`],
    ["element", String(issue.data?.tag)],
    ["allowed", String(issue.data?.allowed) || "no role"],
    ["where", describe(issue.el)],
  ],
});

const roleAllowed: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Role?",
    family: "aria",
    gate: { attrs: ["role"] },
    help: "aria in html limits which roles each element may take. a role that fights the native element confuses assistive tech, because the browser keeps the native behavior.",
    id: RULE_ID,
    label: "role not allowed",
    level: "a",
    source: "ARIA in HTML",
    tier: "certain",
    title: "role is not allowed on this element",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { roleAllowed };
