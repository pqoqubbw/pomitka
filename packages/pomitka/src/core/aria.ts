import { isFocusable, tagOf } from "./dom";
import { attrOf, closestUp, hasAttrOf } from "./el";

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

const NAME_PROHIBITED: ReadonlySet<string> = new Set(
  "caption code deletion emphasis generic insertion mark paragraph presentation none strong subscript superscript suggestion term time".split(
    " "
  )
);

const NAME_FROM_CONTENT: ReadonlySet<string> = new Set(
  "button cell checkbox columnheader comment gridcell heading link menuitem menuitemcheckbox menuitemradio option radio row rowheader sectionheader switch tab tooltip treeitem summary".split(
    " "
  )
);

const NEEDS_NAME: ReadonlySet<string> = new Set(
  "button link checkbox radio switch menuitem menuitemcheckbox menuitemradio tab option textbox searchbox combobox slider spinbutton listbox img treeitem meter progressbar".split(
    " "
  )
);

const LANDMARK_SCOPES = "article, aside, main, nav, section";

const GENERIC_INPUTS = new Set(
  "color date datetime-local file month time week".split(" ")
);

const TAG_ROLES: ReadonlyMap<string, string> = new Map([
  ["aside", "complementary"],
  ["b", "generic"],
  ["bdi", "generic"],
  ["bdo", "generic"],
  ["body", "generic"],
  ["button", "button"],
  ["data", "generic"],
  ["details", "group"],
  ["dialog", "dialog"],
  ["div", "generic"],
  ["fieldset", "group"],
  ["figure", "figure"],
  ["form", "form"],
  ["h1", "heading"],
  ["h2", "heading"],
  ["h3", "heading"],
  ["h4", "heading"],
  ["h5", "heading"],
  ["h6", "heading"],
  ["hr", "separator"],
  ["i", "generic"],
  ["li", "listitem"],
  ["main", "main"],
  ["menu", "list"],
  ["meter", "meter"],
  ["nav", "navigation"],
  ["ol", "list"],
  ["option", "option"],
  ["output", "status"],
  ["p", "paragraph"],
  ["progress", "progressbar"],
  ["q", "generic"],
  ["s", "generic"],
  ["samp", "generic"],
  ["small", "generic"],
  ["span", "generic"],
  ["summary", "summary"],
  ["svg", "graphics-document"],
  ["table", "table"],
  ["td", "cell"],
  ["textarea", "textbox"],
  ["th", "columnheader"],
  ["tr", "row"],
  ["u", "generic"],
  ["ul", "list"],
]);

const isValidRole = (role: string): boolean =>
  ROLES.has(role) || DPUB_ROLES.has(role) || GRAPHICS_ROLES.has(role);

const declaredRole = (el: Element): string | null => {
  const raw = attrOf(el, "role");

  if (raw === null || raw === "") {
    return null;
  }

  const tokens = raw.trim().toLowerCase().split(/\s+/u).filter(Boolean);

  return tokens.find(isValidRole) ?? null;
};

const explicitRole = (el: Element): string | null => {
  const role = declaredRole(el);

  if (role !== null && PRESENTATIONAL_ROLES.has(role) && isFocusable(el)) {
    return null;
  }

  return role;
};

const inputRole = (el: Element) => {
  const type = (attrOf(el, "type") ?? "text").toLowerCase();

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
    return "checkbox";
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

  if (hasAttrOf(el, "list")) {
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

const contextualRole = (el: Element, tag: string): string | undefined => {
  switch (tag) {
    case "a": {
      return hasAttrOf(el, "href") ? "link" : "generic";
    }

    case "area": {
      return hasAttrOf(el, "href") ? "link" : "generic";
    }

    case "img": {
      return attrOf(el, "alt") === "" ? "presentation" : "img";
    }

    case "input": {
      return inputRole(el);
    }

    case "select": {
      return selectRole(el);
    }

    case "header": {
      return closestUp(el, LANDMARK_SCOPES) ? "generic" : "banner";
    }

    case "footer": {
      return closestUp(el, LANDMARK_SCOPES) ? "generic" : "contentinfo";
    }

    case "section": {
      return hasAttrOf(el, "aria-label") || hasAttrOf(el, "aria-labelledby")
        ? "region"
        : "generic";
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

  return TAG_ROLES.get(tag) ?? "";
};

const roleOf = (el: Element): string => explicitRole(el) ?? implicitRole(el);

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
      return /^-?\d+$/u.test(value);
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
  ROLES,
  NAME_FROM_CONTENT,
  NAME_PROHIBITED,
  NEEDS_NAME,
  REQUIRED_ATTRS,
  TAG_ROLES,
  declaredRole,
  explicitRole,
  implicitRole,
  isValidRole,
  isValidValue,
  roleOf,
};
