import { DOC } from "./doc";
import { isFirstSummary, tagOf } from "./dom";
import {
  attrOf,
  closestOf,
  closestUp,
  flatParentOf,
  hasAttrOf,
  matchesOf,
  parentOf,
} from "./el";
import { NON_SPACE_CHAR, SPACE_RUN, SVG_NS } from "./text";

type AttrType =
  | "bool"
  | "tristate"
  | "token"
  | "tokens"
  | "int"
  | "number"
  | "string"
  | "idref"
  | "idrefs";

type AttrSpec = { type: AttrType; values?: string[] };

const ROLES: ReadonlySet<string> = new Set(
  (
    "alert alertdialog application article banner blockquote button caption cell checkbox code columnheader " +
    "combobox comment complementary contentinfo definition deletion dialog directory document emphasis feed " +
    "figure form generic grid gridcell group heading img image insertion link list listbox listitem log main " +
    "mark marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option " +
    "paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search " +
    "searchbox sectionfooter sectionheader separator slider spinbutton status strong subscript suggestion " +
    "superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem"
  ).split(" ")
);

const DPUB_ROLES: ReadonlySet<string> = new Set(
  (
    "abstract acknowledgments afterword appendix backlink biblioentry bibliography biblioref chapter colophon " +
    "conclusion cover credit credits dedication endnote endnotes epigraph epilogue errata example footnote " +
    "foreword glossary glossref index introduction noteref notice pagebreak pagefooter pageheader pagelist " +
    "part preface prologue pullquote qna subtitle tip toc"
  )
    .split(" ")
    .map((name) => `doc-${name}`)
);

const GRAPHICS_ROLES: ReadonlySet<string> = new Set([
  "graphics-document",
  "graphics-object",
  "graphics-symbol",
]);

const PRESENTATIONAL_ROLES: ReadonlySet<string> = new Set([
  "none",
  "presentation",
]);

const BOOL = { type: "bool" } as const;
const TRISTATE = { type: "tristate" } as const;
const INT = { type: "int" } as const;
const NUMBER = { type: "number" } as const;
const STRING = { type: "string" } as const;
const IDREF = { type: "idref" } as const;
const IDREFS = { type: "idrefs" } as const;

const token = (values: string): AttrSpec => ({
  type: "token",
  values: values.split(" "),
});

const ATTRS: Record<string, AttrSpec> = {
  "aria-activedescendant": IDREF,
  "aria-atomic": BOOL,
  "aria-autocomplete": token("inline list both none"),
  "aria-braillelabel": STRING,
  "aria-brailleroledescription": STRING,
  "aria-busy": BOOL,
  "aria-checked": TRISTATE,
  "aria-colcount": INT,
  "aria-colindex": INT,
  "aria-colindextext": STRING,
  "aria-colspan": INT,
  "aria-controls": IDREFS,
  "aria-current": token("page step location date time true false"),
  "aria-describedby": IDREFS,
  "aria-description": STRING,
  "aria-details": IDREFS,
  "aria-disabled": BOOL,
  "aria-dropeffect": {
    type: "tokens",
    values: "copy execute link move none popup".split(" "),
  },
  "aria-errormessage": IDREFS,
  "aria-expanded": token("true false undefined"),
  "aria-flowto": IDREFS,
  "aria-grabbed": token("true false undefined"),
  "aria-haspopup": token("false true menu listbox tree grid dialog"),
  "aria-hidden": token("true false undefined"),
  "aria-invalid": token("grammar false spelling true"),
  "aria-keyshortcuts": STRING,
  "aria-label": STRING,
  "aria-labelledby": IDREFS,
  "aria-level": INT,
  "aria-live": token("assertive off polite"),
  "aria-modal": BOOL,
  "aria-multiline": BOOL,
  "aria-multiselectable": BOOL,
  "aria-orientation": token("horizontal vertical undefined"),
  "aria-owns": IDREFS,
  "aria-placeholder": STRING,
  "aria-posinset": INT,
  "aria-pressed": TRISTATE,
  "aria-readonly": BOOL,
  "aria-relevant": {
    type: "tokens",
    values: "additions all removals text".split(" "),
  },
  "aria-required": BOOL,
  "aria-roledescription": STRING,
  "aria-rowcount": INT,
  "aria-rowindex": INT,
  "aria-rowindextext": STRING,
  "aria-rowspan": INT,
  "aria-selected": token("true false undefined"),
  "aria-setsize": INT,
  "aria-sort": token("ascending descending none other"),
  "aria-valuemax": NUMBER,
  "aria-valuemin": NUMBER,
  "aria-valuenow": NUMBER,
  "aria-valuetext": STRING,
};

const REQUIRED_ATTRS: Record<string, string[]> = {
  checkbox: ["aria-checked"],
  combobox: ["aria-expanded"],
  heading: ["aria-level"],
  menuitemcheckbox: ["aria-checked"],
  menuitemradio: ["aria-checked"],
  meter: ["aria-valuenow"],
  radio: ["aria-checked"],
  scrollbar: ["aria-controls", "aria-valuenow"],
  slider: ["aria-valuenow"],
  switch: ["aria-checked"],
};

const ROLE_ATTRS_1_2: ReadonlySet<string> = new Set(
  (
    "aria-activedescendant aria-autocomplete aria-checked aria-colcount aria-colindex aria-colspan " +
    "aria-expanded aria-level aria-modal aria-multiline aria-multiselectable aria-orientation " +
    "aria-placeholder aria-posinset aria-pressed aria-readonly aria-required aria-rowcount " +
    "aria-rowindex aria-rowspan aria-selected aria-setsize aria-sort aria-valuemax aria-valuemin " +
    "aria-valuenow aria-valuetext"
  ).split(" ")
);

const CELL_ATTRS = "aria-colindex aria-colspan aria-rowindex aria-rowspan";

const GRIDCELL_ATTRS = `${CELL_ATTRS} aria-expanded aria-readonly aria-required aria-selected`;

const HEADER_ATTRS = `${GRIDCELL_ATTRS} aria-sort`;

const RANGE_ATTRS = "aria-valuemax aria-valuemin aria-valuenow aria-valuetext";

const TEXTBOX_ATTRS =
  "aria-activedescendant aria-autocomplete aria-multiline aria-placeholder aria-readonly aria-required";

const MENU_ATTRS = "aria-activedescendant aria-expanded aria-orientation";

const MENU_OPTION_ATTRS =
  "aria-checked aria-expanded aria-posinset aria-readonly aria-setsize";

const ONLY_EXPANDED = "aria-expanded";

const ROLE_ATTRS: ReadonlyMap<string, ReadonlySet<string>> = new Map(
  Object.entries({
    alert: ONLY_EXPANDED,
    alertdialog: "aria-expanded aria-modal",
    application: "aria-activedescendant aria-expanded",
    article: "aria-expanded aria-posinset aria-setsize",
    banner: ONLY_EXPANDED,
    blockquote: "",
    button: "aria-expanded aria-pressed",
    caption: "",
    cell: `${CELL_ATTRS} aria-expanded`,
    checkbox: "aria-checked aria-expanded aria-readonly aria-required",
    code: "",
    columnheader: HEADER_ATTRS,
    combobox:
      "aria-activedescendant aria-autocomplete aria-expanded aria-orientation aria-readonly aria-required",
    complementary: ONLY_EXPANDED,
    contentinfo: ONLY_EXPANDED,
    definition: ONLY_EXPANDED,
    deletion: "",
    dialog: "aria-expanded aria-modal",
    directory: ONLY_EXPANDED,
    document: ONLY_EXPANDED,
    emphasis: "",
    feed: ONLY_EXPANDED,
    figure: ONLY_EXPANDED,
    form: ONLY_EXPANDED,
    generic: "",
    grid: "aria-activedescendant aria-colcount aria-expanded aria-level aria-multiselectable aria-readonly aria-rowcount",
    gridcell: GRIDCELL_ATTRS,
    group: "aria-activedescendant aria-expanded",
    heading: "aria-expanded aria-level",
    img: ONLY_EXPANDED,
    insertion: "",
    link: ONLY_EXPANDED,
    list: ONLY_EXPANDED,
    listbox:
      "aria-activedescendant aria-expanded aria-multiselectable aria-orientation aria-readonly aria-required",
    listitem: "aria-expanded aria-level aria-posinset aria-setsize",
    log: ONLY_EXPANDED,
    main: ONLY_EXPANDED,
    marquee: ONLY_EXPANDED,
    math: ONLY_EXPANDED,
    menu: MENU_ATTRS,
    menubar: MENU_ATTRS,
    menuitem: "aria-expanded aria-posinset aria-setsize",
    menuitemcheckbox: MENU_OPTION_ATTRS,
    menuitemradio: MENU_OPTION_ATTRS,
    meter: RANGE_ATTRS,
    navigation: ONLY_EXPANDED,
    note: ONLY_EXPANDED,
    option: "aria-checked aria-posinset aria-selected aria-setsize",
    paragraph: "",
    progressbar: `${RANGE_ATTRS} aria-expanded`,
    radio: "aria-checked aria-posinset aria-required aria-setsize",
    radiogroup:
      "aria-activedescendant aria-expanded aria-orientation aria-readonly aria-required",
    region: ONLY_EXPANDED,
    row: "aria-activedescendant aria-colindex aria-expanded aria-level aria-posinset aria-rowindex aria-selected aria-setsize",
    rowgroup: "",
    rowheader: HEADER_ATTRS,
    scrollbar: `${RANGE_ATTRS} aria-orientation`,
    search: ONLY_EXPANDED,
    searchbox: TEXTBOX_ATTRS,
    separator: `${RANGE_ATTRS} aria-orientation`,
    slider: `${RANGE_ATTRS} aria-orientation aria-readonly aria-required`,
    spinbutton: `${RANGE_ATTRS} aria-activedescendant aria-readonly aria-required`,
    status: ONLY_EXPANDED,
    strong: "",
    subscript: "",
    superscript: "",
    switch: "aria-checked aria-expanded aria-readonly aria-required",
    tab: "aria-expanded aria-posinset aria-selected aria-setsize",
    table: "aria-colcount aria-expanded aria-rowcount",
    tablist:
      "aria-activedescendant aria-expanded aria-level aria-multiselectable aria-orientation",
    tabpanel: ONLY_EXPANDED,
    term: ONLY_EXPANDED,
    textbox: TEXTBOX_ATTRS,
    time: "",
    timer: ONLY_EXPANDED,
    toolbar: "aria-activedescendant aria-expanded aria-orientation",
    tooltip: ONLY_EXPANDED,
    tree: "aria-activedescendant aria-expanded aria-multiselectable aria-orientation aria-required",
    treegrid:
      "aria-activedescendant aria-colcount aria-expanded aria-level aria-multiselectable aria-orientation aria-readonly aria-required aria-rowcount",
    treeitem:
      "aria-checked aria-expanded aria-level aria-posinset aria-selected aria-setsize",
  }).map(([role, attrs]) => [
    role,
    new Set(attrs.split(" ").filter((name) => name !== "")),
  ])
);

const NAME_PROHIBITED: ReadonlySet<string> = new Set(
  "caption code deletion emphasis generic insertion paragraph presentation none strong subscript superscript".split(
    " "
  )
);

const NAME_PROHIBITED_DRAFT: ReadonlySet<string> = new Set(
  "mark suggestion term time".split(" ")
);

const NAME_FROM_CONTENT: ReadonlySet<string> = new Set(
  "button cell checkbox columnheader comment gridcell heading link menuitem menuitemcheckbox menuitemradio option radio row rowheader sectionheader switch tab tooltip treeitem summary doc-backlink doc-biblioref doc-glossref doc-noteref".split(
    " "
  )
);

const NEEDS_NAME: ReadonlySet<string> = new Set(
  "button link checkbox radio switch menuitem menuitemcheckbox menuitemradio tab option textbox searchbox combobox slider spinbutton listbox img treeitem meter progressbar".split(
    " "
  )
);

const LANDMARK_SCOPES = "article, aside, main, nav, section";

const ASIDE_SCOPES = "article, aside, nav, section";

const WIDGET_ROLES: ReadonlySet<string> = new Set([
  "button",
  "checkbox",
  "combobox",
  "gridcell",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem",
]);

const FIELD_INPUTS: ReadonlySet<string> = new Set(
  "color date datetime-local file month password time week".split(" ")
);

const GENERIC_INPUTS = new Set(
  "color date datetime-local file month time week".split(" ")
);

const INPUT_TYPES: ReadonlySet<string> = new Set(
  "button checkbox color date datetime-local email file hidden image month number password radio range reset search submit tel text time url week".split(
    " "
  )
);

const LIST_INPUTS: ReadonlySet<string> = new Set(
  "email search tel text url".split(" ")
);

const LIST_TAGS: ReadonlySet<string> = new Set(["dir", "menu", "ol", "ul"]);

const SECTIONING_TAGS: ReadonlySet<string> = new Set([
  "aside",
  "footer",
  "header",
  "section",
]);

const NAMED_ROLES: ReadonlySet<string> = new Set(["form", "region"]);

const GRID_ROLES: ReadonlySet<string> = new Set(["grid", "treegrid"]);

const ROLE_SYNONYMS: ReadonlyMap<string, string> = new Map([
  ["directory", "list"],
]);

const GLOBAL_ATTRS: readonly string[] = (
  "aria-atomic aria-busy aria-controls aria-current aria-describedby aria-details aria-disabled " +
  "aria-dropeffect aria-errormessage aria-flowto aria-grabbed aria-haspopup aria-hidden aria-invalid " +
  "aria-keyshortcuts aria-label aria-labelledby aria-live aria-owns aria-relevant aria-roledescription"
).split(" ");

const PRESENTATION_CONFLICT_FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden" i]), select, textarea, iframe, [tabindex], [contenteditable=""], [contenteditable="true" i]';

const EDITABLE = '[contenteditable]:not([contenteditable="false" i])';

const TAG_ROLES: ReadonlyMap<string, string> = new Map([
  ["address", "group"],
  ["article", "article"],
  ["b", "generic"],
  ["bdi", "generic"],
  ["bdo", "generic"],
  ["blockquote", "blockquote"],
  ["body", "generic"],
  ["button", "button"],
  ["caption", "caption"],
  ["code", "code"],
  ["data", "generic"],
  ["dd", "definition"],
  ["del", "deletion"],
  ["details", "group"],
  ["dfn", "term"],
  ["dialog", "dialog"],
  ["dir", "list"],
  ["div", "generic"],
  ["dt", "term"],
  ["em", "emphasis"],
  ["fieldset", "group"],
  ["figure", "figure"],
  ["form", "form"],
  ["h1", "heading"],
  ["h2", "heading"],
  ["h3", "heading"],
  ["h4", "heading"],
  ["h5", "heading"],
  ["h6", "heading"],
  ["hgroup", "group"],
  ["hr", "separator"],
  ["i", "generic"],
  ["ins", "insertion"],
  ["main", "main"],
  ["mark", "mark"],
  ["menu", "list"],
  ["meter", "meter"],
  ["nav", "navigation"],
  ["ol", "list"],
  ["optgroup", "group"],
  ["option", "option"],
  ["output", "status"],
  ["p", "paragraph"],
  ["progress", "progressbar"],
  ["q", "generic"],
  ["s", "deletion"],
  ["samp", "generic"],
  ["search", "search"],
  ["small", "generic"],
  ["span", "generic"],
  ["strong", "strong"],
  ["sub", "subscript"],
  ["sup", "superscript"],
  ["svg", "graphics-document"],
  ["table", "table"],
  ["tbody", "rowgroup"],
  ["textarea", "textbox"],
  ["tfoot", "rowgroup"],
  ["thead", "rowgroup"],
  ["time", "time"],
  ["tr", "row"],
  ["u", "generic"],
  ["ul", "list"],
]);

const isValidRole = (role: string): boolean =>
  ROLES.has(role) || DPUB_ROLES.has(role) || GRAPHICS_ROLES.has(role);

type IdLookup = Node & { getElementById?: (id: string) => Element | null };

type ListInput = Element & { list: Element | null };

const isIdLookup = (node: Node): node is IdLookup => "getElementById" in node;

const isListInput = (el: Element): el is ListInput => "list" in el;

const filledText = (value: string | null): boolean =>
  value !== null && NON_SPACE_CHAR.test(value);

const referenceNames = (root: Node, id: string): boolean => {
  if (id === "") {
    return false;
  }

  const target =
    (isIdLookup(root) ? root.getElementById?.(id) : null) ??
    DOC.getElementById(document, id);

  return (
    target !== null &&
    (filledText(target.textContent ?? null) ||
      filledText(attrOf(target, "aria-label")))
  );
};

const referencesExist = (el: Element): boolean => {
  const raw = attrOf(el, "aria-labelledby");

  if (!filledText(raw)) {
    return false;
  }

  const root = el.getRootNode();

  return (raw ?? "").split(SPACE_RUN).some((id) => referenceNames(root, id));
};

const hasAuthorName = (el: Element): boolean =>
  filledText(attrOf(el, "aria-label")) || referencesExist(el);

const hasNameOrTitle = (el: Element): boolean =>
  hasAuthorName(el) || filledText(attrOf(el, "title"));

const hasSvgName = (el: Element): boolean =>
  hasAuthorName(el) ||
  [...el.children].some(
    (child) => tagOf(child) === "title" && filledText(child.textContent ?? null)
  );

const ROLE_SPLIT = /\s+/u;

const roleTokens = (el: Element): string[] =>
  (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(ROLE_SPLIT)
    .filter((part) => part !== "");

const declaredRole = (el: Element): string | null => {
  const raw = attrOf(el, "role");

  if (raw === null || raw === "") {
    return null;
  }

  for (const part of raw.trim().toLowerCase().split(ROLE_SPLIT)) {
    if (isValidRole(part) && (!NAMED_ROLES.has(part) || hasNameOrTitle(el))) {
      return part;
    }
  }

  return null;
};

const isEditable = (el: Element): boolean => matchesOf(el, EDITABLE);

const overridesPresentation = (el: Element): boolean =>
  (matchesOf(el, PRESENTATION_CONFLICT_FOCUSABLE) &&
    !matchesOf(el, ":disabled")) ||
  GLOBAL_ATTRS.some((name) => hasAttrOf(el, name));

const explicitRole = (el: Element): string | null => {
  const role = declaredRole(el);

  if (
    role !== null &&
    PRESENTATIONAL_ROLES.has(role) &&
    overridesPresentation(el)
  ) {
    return null;
  }

  return role;
};

const inputType = (el: Element): string => {
  const type = (attrOf(el, "type") ?? "").trim().toLowerCase();

  return INPUT_TYPES.has(type) ? type : "text";
};

const hasSuggestions = (el: Element): boolean =>
  hasAttrOf(el, "list") && isListInput(el) && el.list !== null;

const inputRole = (el: Element) => {
  const type = inputType(el);

  if (type === "hidden") {
    return "none";
  }

  if (
    type === "button" ||
    type === "submit" ||
    type === "reset" ||
    type === "image"
  ) {
    return "button";
  }

  if (type === "checkbox") {
    return hasAttrOf(el, "switch") ? "switch" : "checkbox";
  }

  if (type === "radio") {
    return "radio";
  }

  if (type === "range") {
    return "slider";
  }

  if (type === "number") {
    return "spinbutton";
  }

  if (type === "password") {
    return "";
  }

  if (LIST_INPUTS.has(type) && hasSuggestions(el)) {
    return "combobox";
  }

  if (type === "search") {
    return "searchbox";
  }

  if (GENERIC_INPUTS.has(type)) {
    return "generic";
  }

  return "textbox";
};

type SelectLike = Element & { multiple: boolean; size: number };

const isSelectLike = (el: Element): el is SelectLike =>
  "multiple" in el && "size" in el;

const selectRole = (el: Element): string => {
  if (isSelectLike(el) && (el.multiple || el.size > 1)) {
    return "listbox";
  }

  return "combobox";
};

const inGrid = (el: Element): boolean => {
  const table = closestOf(el, "table");

  return table !== null && GRID_ROLES.has(explicitRole(table) ?? "");
};

const headerRole = (el: Element): string => {
  const scope = (attrOf(el, "scope") ?? "").trim().toLowerCase();

  if (scope === "row" || scope === "rowgroup") {
    return "rowheader";
  }

  if (scope === "col" || scope === "colgroup") {
    return "columnheader";
  }

  const row = parentOf(el);

  if (row === null || parentOf(row)?.localName === "thead") {
    return "columnheader";
  }

  return [...row.children].some((cell) => tagOf(cell) === "td")
    ? "rowheader"
    : "columnheader";
};

const renderedParentOf = (el: Element): Element | null => {
  let parent = flatParentOf(el);

  while (parent !== null && tagOf(parent) === "slot") {
    parent = flatParentOf(parent);
  }

  return parent;
};

const listItemRole = (el: Element): string => {
  const parent = renderedParentOf(el);

  if (parent === null) {
    return "generic";
  }

  const role = explicitRole(parent);
  const listed =
    role === null
      ? LIST_TAGS.has(tagOf(parent))
      : (ROLE_SYNONYMS.get(role) ?? role) === "list";

  return listed ? "listitem" : "generic";
};

const svgRole = (el: Element, tag: string): string | undefined => {
  switch (tag) {
    case "a": {
      return hasAttrOf(el, "href") || hasAttrOf(el, "xlink:href")
        ? "link"
        : "generic";
    }

    case "g": {
      return hasSvgName(el) ? "group" : "";
    }

    case "image": {
      return hasSvgName(el) ? "img" : "";
    }

    default: {
      return undefined;
    }
  }
};

const sectioningRole = (el: Element, tag: string): string => {
  if (tag === "header") {
    return closestUp(el, LANDMARK_SCOPES) ? "generic" : "banner";
  }

  if (tag === "footer") {
    return closestUp(el, LANDMARK_SCOPES) ? "generic" : "contentinfo";
  }

  if (tag === "aside") {
    return closestUp(el, ASIDE_SCOPES) && !hasNameOrTitle(el)
      ? "generic"
      : "complementary";
  }

  return hasNameOrTitle(el) ? "region" : "generic";
};

const contextualRole = (el: Element, tag: string): string | undefined => {
  if (el.namespaceURI === SVG_NS) {
    return svgRole(el, tag);
  }

  if (SECTIONING_TAGS.has(tag)) {
    return sectioningRole(el, tag);
  }

  switch (tag) {
    case "a": {
      return hasAttrOf(el, "href") ? "link" : "generic";
    }

    case "area": {
      return hasAttrOf(el, "href") ? "link" : "generic";
    }

    case "img": {
      return attrOf(el, "alt") === "" && !hasAuthorName(el)
        ? "presentation"
        : "img";
    }

    case "input": {
      return inputRole(el);
    }

    case "select": {
      return selectRole(el);
    }

    case "summary": {
      return isFirstSummary(el) ? "summary" : "generic";
    }

    case "li": {
      return listItemRole(el);
    }

    case "td": {
      return inGrid(el) ? "gridcell" : "cell";
    }

    case "th": {
      return headerRole(el);
    }

    default: {
      return undefined;
    }
  }
};

const implicitRole = (el: Element): string => {
  const tag = tagOf(el);
  const contextual = contextualRole(el, tag);

  if (contextual !== undefined) {
    return contextual;
  }

  return el.namespaceURI === SVG_NS && tag !== "svg"
    ? ""
    : (TAG_ROLES.get(tag) ?? "");
};

const roleOf = (el: Element): string => {
  const role = explicitRole(el);

  return role === null ? implicitRole(el) : (ROLE_SYNONYMS.get(role) ?? role);
};

const isValidValue = (spec: AttrSpec, raw: string): boolean => {
  const value = raw.trim().toLowerCase();

  if (value === "") {
    return true;
  }

  switch (spec.type) {
    case "bool": {
      return value === "true" || value === "false";
    }

    case "tristate": {
      return (
        value === "true" ||
        value === "false" ||
        value === "mixed" ||
        value === "undefined"
      );
    }

    case "token": {
      return spec.values?.includes(value) ?? true;
    }

    case "tokens": {
      return value
        .split(/\s+/u)
        .every((t) => spec.values?.includes(t) ?? false);
    }

    case "int": {
      return /^[-+]?\d+$/u.test(value);
    }

    case "number": {
      return Number.isFinite(Number(value));
    }

    case "idref": {
      return true;
    }

    case "idrefs": {
      return true;
    }

    case "string": {
      return true;
    }

    default: {
      return true;
    }
  }
};

export type { AttrSpec };
export {
  ATTRS,
  EDITABLE,
  FIELD_INPUTS,
  ROLES,
  NAME_FROM_CONTENT,
  NAMED_ROLES,
  NAME_PROHIBITED,
  NAME_PROHIBITED_DRAFT,
  NEEDS_NAME,
  PRESENTATIONAL_ROLES,
  REQUIRED_ATTRS,
  ROLE_ATTRS,
  ROLE_ATTRS_1_2,
  TAG_ROLES,
  declaredRole,
  roleTokens,
  explicitRole,
  hasSuggestions,
  implicitRole,
  inputType,
  isEditable,
  isValidRole,
  isValidValue,
  roleOf,
  WIDGET_ROLES,
};
