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

const ROLES = new Set(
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

const isValidRole = (role: string): boolean =>
  ROLES.has(role) || role.startsWith("doc-") || role.startsWith("graphics-");

const explicitRole = (el: Element): string | null => {
  const raw = el.getAttribute("role");

  if (!raw) {
    return null;
  }

  const tokens = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return tokens.find(isValidRole) ?? null;
};

const inputRole = (el: HTMLInputElement) => {
  const type = (el.getAttribute("type") ?? "text").toLowerCase();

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

  if (el.hasAttribute("list")) {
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

const implicitRole = (el: Element): string => {
  const tag = el.localName;

  switch (tag) {
    case "a":

    case "area": {
      return el.hasAttribute("href") ? "link" : "generic";
    }

    case "button": {
      return "button";
    }

    case "input": {
      return inputRole(el as HTMLInputElement);
    }

    case "select": {
      const select = el as HTMLSelectElement;

      return select.multiple || select.size > 1 ? "listbox" : "combobox";
    }

    case "textarea": {
      return "textbox";
    }

    case "img": {
      return el.getAttribute("alt") === "" ? "presentation" : "img";
    }

    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":

    case "h6": {
      return "heading";
    }

    case "ul":
    case "ol":

    case "menu": {
      return "list";
    }

    case "li": {
      return "listitem";
    }

    case "nav": {
      return "navigation";
    }

    case "main": {
      return "main";
    }

    case "aside": {
      return "complementary";
    }

    case "header": {
      return el.parentElement?.closest(LANDMARK_SCOPES) ? "generic" : "banner";
    }

    case "footer": {
      return el.parentElement?.closest(LANDMARK_SCOPES)
        ? "generic"
        : "contentinfo";
    }

    case "section": {
      return el.hasAttribute("aria-label") || el.hasAttribute("aria-labelledby")
        ? "region"
        : "generic";
    }

    case "form": {
      return "form";
    }

    case "table": {
      return "table";
    }

    case "tr": {
      return "row";
    }

    case "td": {
      return "cell";
    }

    case "th": {
      return "columnheader";
    }

    case "dialog": {
      return "dialog";
    }

    case "details":

    case "fieldset": {
      return "group";
    }

    case "summary": {
      return "summary";
    }

    case "figure": {
      return "figure";
    }

    case "hr": {
      return "separator";
    }

    case "option": {
      return "option";
    }

    case "progress": {
      return "progressbar";
    }

    case "meter": {
      return "meter";
    }

    case "output": {
      return "status";
    }

    case "p": {
      return "paragraph";
    }

    case "svg": {
      return "graphics-document";
    }

    case "div":
    case "span":
    case "b":
    case "i":
    case "u":
    case "s":
    case "small":
    case "bdi":
    case "bdo":
    case "data":
    case "q":
    case "samp":

    case "body": {
      return "generic";
    }

    default: {
      return "";
    }
  }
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
      return value.split(/\s+/).every((t) => spec.values?.includes(t));
    }

    case "int": {
      return /^-?\d+$/.test(value);
    }

    case "number": {
      return Number.isFinite(Number(value));
    }

    default: {
      return true;
    }
  }
};

export type { AttrSpec };
export {
  ATTRS,
  NAME_FROM_CONTENT,
  NAME_PROHIBITED,
  NEEDS_NAME,
  REQUIRED_ATTRS,
  explicitRole,
  implicitRole,
  isValidRole,
  isValidValue,
  roleOf,
};
