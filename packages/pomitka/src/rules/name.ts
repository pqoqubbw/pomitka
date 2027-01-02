import { accessibleName, labelsOf, unsureName } from "../core/accname";
import {
  FIELD_INPUTS,
  NAME_FROM_CONTENT,
  NEEDS_NAME,
  PRESENTATIONAL_ROLES,
  TAG_ROLES,
  declaredRole,
  explicitRole,
  roleOf,
} from "../core/aria";
import {
  FOCUSABLE,
  describe,
  hasOwnText,
  hasTabIndex,
  hidesWords,
  isDisabled,
  isFirstSummary,
  isInvisible,
  isRendered,
  isUnexposed,
  STYLE_VISIBLE,
} from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestUp,
  domIdOf,
  hasAttrOf,
  matchesOf,
  parentOf,
  insideClobbered,
} from "../core/el";
import { namedByGlyph } from "../core/icon-font";
import { FIELD_TAGS, HUMAN_TEXT } from "../core/keywords";
import { indexed } from "../core/native";
import { inPresentationalChildren } from "../core/presentational";
import {
  GLYPH_LINE,
  GLYPH_REASON,
  GLYPHS,
  HIDDEN_WORDS_LINE,
  HIDDEN_WORDS_REASON,
  PARKED_REASON,
  UNLOADED_LINE,
  UNLOADED_REASON,
  UNSURE_REASON,
} from "../core/reasons";
import { code, note } from "../core/sheet";
import { filled, unloadedIn } from "../core/unloaded";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "name";

const ICON_ONLY = /^\s*\p{Co}\s*\p{Co}?\s*$/u;

const APPLE_LOGO = "\u{F8FF}";

const LABELED_ROLES: ReadonlySet<string> = new Set([
  "textbox",
  "combobox",
  "searchbox",
  "listbox",
]);

const SPOKEN: ReadonlyMap<string, string> = new Map([["summary", "button"]]);

const STATUS_ROLES: ReadonlySet<string> = new Set(["meter", "progressbar"]);

const FILLED_IN =
  'input, select, textarea, iframe, [role~="switch" i], [role~="checkbox" i], [role~="radio" i]';

const OPTIONAL_ROLES: ReadonlySet<string> = new Set([
  "dialog",
  "alertdialog",
  "tooltip",
]);

const CONTEXT_TAGS = [
  "a",
  "area",
  "img",
  "input",
  "select",
  "header",
  "footer",
  "section",
  "iframe",
  "frame",
  "summary",
];

const NAME_TAGS: readonly string[] = [
  ...CONTEXT_TAGS,
  ...[...TAG_ROLES]
    .filter(([, role]) => NEEDS_NAME.has(role) || OPTIONAL_ROLES.has(role))
    .map(([tag]) => tag),
];

const LINK_ROLES: ReadonlySet<string> = new Set([
  "doc-backlink",
  "doc-biblioref",
  "doc-glossref",
  "doc-noteref",
]);

const FRAMES = "iframe, frame";

const INVISIBLE_REASON =
  "the control is invisible and may sit on top of a visible one";

const DIALOG_REASON = "a dialog without a name is announced only by its role";

const TOOLTIP_REASON = "tooltip text often arrives when it opens";

const TITLE_REASON =
  "an svg inside has a title but a presentational role, and browsers disagree on whether the title still names it";

const LINE_MAX = 40;

const BLANK_REASON =
  "its content is a blank space, so browsers read the title only as a description";

const LATER_REASON =
  "a script puts its content in later, and that content may name it";

const STATUS_REASON = "status indicators are often described by nearby text";

const CROSS_ROOT_REASON =
  "aria-labelledby points at an id outside its shadow root, which browsers do not follow";

const frameInFocusOrder = (el: Element): boolean =>
  !PRESENTATIONAL_ROLES.has(declaredRole(el) ?? "") &&
  !(hasAttrOf(el, "tabindex") && hasTabIndex(el) && el.tabIndex < 0);

const titledInside = (el: Element): boolean =>
  [...el.querySelectorAll("svg > title")].some((title) => {
    const svg = title.parentElement;

    return (
      (title.textContent ?? "").trim() !== "" &&
      svg !== null &&
      PRESENTATIONAL_ROLES.has(explicitRole(svg) ?? "") &&
      !isUnexposed(svg)
    );
  });

const roleToCheck = (el: Element): string | null => {
  if (el.localName === "area") {
    return null;
  }

  if (matchesOf(el, FRAMES)) {
    return frameInFocusOrder(el) ? "frame" : null;
  }

  if (el instanceof HTMLInputElement) {
    if (el.type === "image") {
      return null;
    }

    if (FIELD_INPUTS.has(el.type)) {
      return "textbox";
    }
  }

  if (el.localName === "summary") {
    return isFirstSummary(el) ? "summary" : null;
  }

  const role = roleOf(el);

  if (OPTIONAL_ROLES.has(role)) {
    return role;
  }

  if (LINK_ROLES.has(role)) {
    return "link";
  }

  if (role === "img" || !NEEDS_NAME.has(role)) {
    return null;
  }

  return role;
};

const popupOf = (el: Element): boolean => {
  const id = domIdOf(el);

  if (id === "") {
    return false;
  }

  const escaped = CSS.escape(id);
  const selector = `[aria-controls~="${escaped}"], [aria-owns~="${escaped}"]`;
  const root = el.getRootNode();
  const scopes = root instanceof ShadowRoot ? [root, document] : [document];

  return scopes.some((scope) =>
    [...scope.querySelectorAll(selector)].some(
      (owner) =>
        (attrOf(owner, "role") ?? "").includes("combobox") ||
        owner.localName === "input"
    )
  );
};

const namedElsewhere = (el: Element, role: string): boolean => {
  if (role === "listbox" || role === "tree" || role === "grid") {
    return popupOf(el);
  }

  if (role === "combobox" && !(el instanceof HTMLInputElement)) {
    return Boolean(el.querySelector('input, textarea, [role~="textbox"]'));
  }

  return false;
};

const skipped = (el: Element): boolean =>
  isUnexposed(el) ||
  !isRendered(el) ||
  inPresentationalChildren(el) ||
  Boolean(closestUp(el, "select, datalist"));

const frameIsNamed = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width <= 1 ||
    rect.height <= 1 ||
    filled(el, "title") ||
    filled(el, "aria-label") ||
    hasAttrOf(el, "aria-labelledby")
  );
};

const isParent = (node: Node): node is Node & ParentNode =>
  "querySelectorAll" in node;

const hrefOf = (el: Element): string => ("href" in el ? String(el.href) : "");

const mapOf = (img: Element): Element | null => {
  const usemap = attrOf(img, "usemap") ?? "";
  const hash = usemap.indexOf("#");

  if (hash === -1) {
    return null;
  }

  const wanted = usemap.slice(hash + 1);
  const root = img.getRootNode();

  if (wanted === "" || !isParent(root)) {
    return null;
  }

  const maps = root.querySelectorAll("map");

  return (
    [...maps].find(
      (map) => attrOf(map, "name") === wanted || domIdOf(map) === wanted
    ) ?? null
  );
};

const areaNamed = (area: Element, areas: readonly Element[]): boolean => {
  if (
    filled(area, "aria-labelledby") ||
    filled(area, "aria-label") ||
    filled(area, "alt") ||
    filled(area, "title")
  ) {
    return true;
  }

  if (attrOf(area, "alt") !== "") {
    return false;
  }

  const href = hrefOf(area);

  return areas.some(
    (other) => other !== area && hrefOf(other) === href && filled(other, "alt")
  );
};

const imageMapCheck = (img: Element): Finding[] | null => {
  const map = mapOf(img);

  if (map === null || isUnexposed(img) || inPresentationalChildren(img)) {
    return null;
  }

  const rect = img.getBoundingClientRect();

  if (rect.width < 1 || rect.height < 1) {
    return null;
  }

  const areas = [...map.querySelectorAll("area[href]")];
  const findings: Finding[] = [];

  for (const [index, area] of indexed(areas)) {
    if (!isUnexposed(area) && !areaNamed(area, areas)) {
      findings.push({
        data: {
          area: describe(area),
          attribute: `area ${index + 1} of ${areas.length}`,
          href: attrOf(area, "href") ?? "",
          role: "image map area",
        },
        rule: RULE_ID,
        tier: "certain",
      });
    }
  }

  return findings.length === 0 ? null : findings;
};

const asked = (role: string, reason: string): Finding => ({
  data: { role },
  reason,
  rule: RULE_ID,
  tier: "review",
});

const LAZY_SLOT = '[class*="lazy" i]:is(div, picture, span)';

const BACKGROUND_NAME = /^data-(?:.*-)?(?:background|bg|bgset)(?:-|$)/u;

const UNSEEN = "noscript, script, style, template";

const paintsNothing = (leaf: Element): boolean =>
  getComputedStyle(leaf).backgroundImage === "none" &&
  [null, "::before", "::after"].every((pseudo) => {
    const { backgroundImage, maskImage } = getComputedStyle(leaf, pseudo);

    return maskImage === "none" && !backgroundImage.includes("url(");
  });

const LOADED = /(?<!not)(?:^|[-_\s])loaded|lazyloaded/iu;

const THIN = 6;

const UNFILLED = "rgba(0, 0, 0, 0)";

const edgeless = (style: CSSStyleDeclaration): boolean =>
  ["top", "right", "bottom", "left"].every(
    (side) => style.getPropertyValue(`border-${side}-width`) === "0px"
  );

const spacesOnly = (style: CSSStyleDeclaration): boolean =>
  ["none", "normal"].includes(style.content) ||
  (style.content === '""' &&
    style.backgroundColor === UNFILLED &&
    style.backgroundImage === "none" &&
    style.boxShadow === "none" &&
    edgeless(style));

const looksEmpty = (el: Element): boolean => {
  const style = getComputedStyle(el);
  const { height, width } = el.getBoundingClientRect();
  const thinnest = Math.min(height, width);

  return (
    edgeless(style) &&
    style.clipPath === "none" &&
    (thinnest === 0 || thinnest >= THIN) &&
    ["::before", "::after"].every((pseudo) =>
      spacesOnly(getComputedStyle(el, pseudo))
    )
  );
};

const inLazySlot = (leaf: Element, el: Element): boolean => {
  const bare = leaf.classList.length === 0 && matchesOf(leaf, "div, span");
  const up = bare ? parentOf(leaf) : null;

  return (
    matchesOf(leaf, LAZY_SLOT) ||
    (up !== null &&
      up !== el &&
      matchesOf(up, LAZY_SLOT) &&
      !LOADED.test(attrOf(up, "class") ?? "") &&
      looksEmpty(leaf) &&
      paintsNothing(up))
  );
};

const fillsLater = (leaf: Element, el: Element): boolean =>
  inLazySlot(leaf, el) &&
  checkVisibilityOf(leaf, STYLE_VISIBLE) &&
  !isUnexposed(leaf) &&
  !leaf.getAttributeNames().some((name) => BACKGROUND_NAME.test(name)) &&
  paintsNothing(leaf);

const leavesOf = (el: Element): Element[] =>
  [...el.querySelectorAll("*")].filter(
    (node) =>
      !matchesOf(node, UNSEEN) &&
      [...node.children].every((child) => matchesOf(child, UNSEEN))
  );

const holdsLazySlot = (el: Element): boolean =>
  leavesOf(el).some((leaf) => fillsLater(leaf, el));

const holdsOnlyLazySlots = (el: Element): boolean => {
  const leaves = leavesOf(el);

  return leaves.length > 0 && leaves.every((leaf) => fillsLater(leaf, el));
};

const pictureIn = (el: Element): Finding | "loading" | null => {
  const unloaded = NAME_FROM_CONTENT.has(roleOf(el)) ? unloadedIn(el) : null;

  return unloaded === "later" ? asked(roleOf(el), UNLOADED_REASON) : unloaded;
};

const doubtOf = (
  el: Element,
  role: string,
  { crossRoot, parked, unsure }: ReturnType<typeof accessibleName>
): string | null => {
  if (crossRoot) {
    return CROSS_ROOT_REASON;
  }

  if (unsure) {
    return UNSURE_REASON;
  }

  if (parked) {
    return PARKED_REASON;
  }

  if (NAME_FROM_CONTENT.has(roleOf(el)) && hidesWords(el)) {
    return HIDDEN_WORDS_REASON;
  }

  if (NAME_FROM_CONTENT.has(roleOf(el)) && holdsOnlyLazySlots(el)) {
    return LATER_REASON;
  }

  if (NAME_FROM_CONTENT.has(roleOf(el)) && filled(el, "title")) {
    return BLANK_REASON;
  }

  if (titledInside(el)) {
    return TITLE_REASON;
  }

  if (OPTIONAL_ROLES.has(role)) {
    return role === "tooltip" ? TOOLTIP_REASON : DIALOG_REASON;
  }

  return STATUS_ROLES.has(role) ? STATUS_REASON : null;
};

const unnamed = (
  el: Element,
  role: string,
  named: ReturnType<typeof accessibleName>,
  ctx: RuleContext
): Finding | null => {
  const picture = pictureIn(el);

  if (picture !== null) {
    return picture === "loading" ? null : picture;
  }

  const unsure = unsureName(el, named, ctx);

  if (unsure === null) {
    return null;
  }

  const reason = doubtOf(el, role, { ...named, unsure });

  return reason === null
    ? { data: { role }, rule: RULE_ID, tier: "certain" }
    : asked(role, reason);
};

const saysNothing = (name: string): boolean =>
  ICON_ONLY.test(name) && !name.includes(APPLE_LOGO);

const isDescribed = (el: Element): boolean =>
  filled(el, "aria-describedby") ||
  filled(el, "aria-description") ||
  el.querySelector("[title]") !== null;

const speaks = (el: Element): boolean =>
  hasOwnText(el) && !ICON_ONLY.test(el.textContent ?? "");

const OTHER_NAMES = [
  "aria-label",
  "aria-labelledby",
  "placeholder",
  "title",
] as const;

const labeledOnly = (el: Element): boolean => {
  const labels = labelsOf(el);

  return (
    labels.length > 0 &&
    !OTHER_NAMES.some((name) => hasAttrOf(el, name)) &&
    labels.every(
      (label) => label.querySelector("[title]") === null && !titledInside(label)
    )
  );
};

const glyphNamed = (
  el: Element,
  role: string,
  named: ReturnType<typeof accessibleName>,
  ctx: RuleContext
): Finding | null => {
  if (!GLYPHS.test(named.name) && !namedByGlyph(el, named.name, ctx)) {
    return null;
  }

  const picture = pictureIn(el);

  if (picture !== null) {
    return picture === "loading" ? null : picture;
  }

  return saysNothing(named.name) &&
    (NAME_FROM_CONTENT.has(roleOf(el)) || labeledOnly(el)) &&
    !isDescribed(el) &&
    !isInvisible(el) &&
    !holdsLazySlot(el) &&
    doubtOf(el, role, named) === null
    ? { data: { glyph: "yes", role }, rule: RULE_ID, tier: "certain" }
    : asked(role, GLYPH_REASON);
};

const isClosedDialog = (
  el: Element,
  role: string,
  ctx: RuleContext
): boolean => {
  const { height, width } = el.getBoundingClientRect();

  return (
    (role === "dialog" || role === "alertdialog") &&
    height * width === 0 &&
    el.childElementCount === 0 &&
    !hasOwnText(el) &&
    ctx.shadowRootOf(el) === null
  );
};

const passedOver = (el: Element, role: string, ctx: RuleContext): boolean =>
  skipped(el) || isClosedDialog(el, role, ctx);

const showsLater = (el: Element): boolean => {
  const host = parentOf(el);
  const { opacity, pointerEvents } = getComputedStyle(el);

  return (
    Number(opacity) === 0 &&
    pointerEvents !== "none" &&
    host !== null &&
    !isInvisible(host) &&
    el.querySelector(":scope svg *") !== null
  );
};

const isClear = (el: Element): boolean =>
  Number(getComputedStyle(el).opacity) === 0;

const TICKED = 'input:is([type="checkbox" i], [type="radio" i])';

const TICKED_ROLES =
  'button, [role~="button" i], [role~="checkbox" i], [role~="menuitemcheckbox" i], [role~="menuitemradio" i], [role~="option" i], [role~="radio" i], [role~="switch" i]';

const drawnByStyles = (el: Element): boolean => {
  const around = parentOf(parentOf(el) ?? el);

  return (
    matchesOf(el, TICKED) &&
    !(el instanceof HTMLElement && el.tabIndex < 0) &&
    isClear(el) &&
    around !== null &&
    !isInvisible(around) &&
    getComputedStyle(el).pointerEvents !== "none" &&
    !insideClobbered(el) &&
    around.querySelector(TICKED_ROLES) === null
  );
};

const isUsable = (el: Element): boolean =>
  isRendered(el) &&
  !isUnexposed(el) &&
  !isDisabled(el) &&
  roleToCheck(el) !== null;

const newPanels = (): Map<Element, Element[]> => new Map();

const firstTwoIn = (panel: Element, ctx: RuleContext): Element[] => {
  const known = ctx.slice("name:panels", newPanels);
  let found = known.get(panel);

  if (found === undefined) {
    found = [];

    for (const el of panel.querySelectorAll(FOCUSABLE)) {
      if (isUsable(el)) {
        found.push(el);
      }

      if (found.length === 2) {
        break;
      }
    }

    known.set(panel, found);
  }

  return found;
};

const LIFTED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const hangsOver = (el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = parentOf(at)) {
    if (LIFTED.has(getComputedStyle(at).position)) {
      return true;
    }
  }

  return false;
};

const holdsPlace = (panel: Element): boolean => {
  const { float, position } = getComputedStyle(panel);

  return (
    float === "none" &&
    position !== "sticky" &&
    HUMAN_TEXT.test(panel.textContent ?? "") &&
    !hangsOver(panel)
  );
};

const inFadedPanel = (el: Element, ctx: RuleContext): boolean => {
  if (isClear(el)) {
    return false;
  }

  let panel = parentOf(el);

  while (panel !== null && !isClear(panel)) {
    panel = parentOf(panel);
  }

  if (panel === null || el.querySelector("svg *, img") !== null) {
    return panel !== null;
  }

  return matchesOf(el, "a, button")
    ? holdsPlace(panel)
    : matchesOf(el, FILLED_IN) &&
        firstTwoIn(panel, ctx).some((other) => other !== el);
};

const check = (el: Element, ctx: RuleContext): Finding | Finding[] | null => {
  if (el.localName === "img" && hasAttrOf(el, "usemap")) {
    return imageMapCheck(el);
  }

  const role = roleToCheck(el);

  if (role === null || namedElsewhere(el, role)) {
    return null;
  }

  if (
    (el.localName === "button" || matchesOf(el, "a[href]")) &&
    NAME_FROM_CONTENT.has(role) &&
    speaks(el) &&
    !hasAttrOf(el, "aria-labelledby")
  ) {
    return null;
  }

  if (passedOver(el, role, ctx)) {
    return null;
  }

  if (role === "frame" && frameIsNamed(el)) {
    return null;
  }

  const named = accessibleName(el);

  if (named.name !== "") {
    return OPTIONAL_ROLES.has(role) ? null : glyphNamed(el, role, named, ctx);
  }

  if (isInvisible(el)) {
    if (OPTIONAL_ROLES.has(role)) {
      return null;
    }

    if (!showsLater(el) && !drawnByStyles(el) && !inFadedPanel(el, ctx)) {
      return asked(role, INVISIBLE_REASON);
    }
  }

  return unnamed(el, role, named, ctx);
};

const headline = (issue: Issue): string =>
  issue.reason === GLYPH_REASON || issue.data?.glyph === "yes"
    ? "named only by an icon font character"
    : "no accessible name";

const REVIEW_LINES: ReadonlyMap<string, string> = new Map([
  [INVISIBLE_REASON, "Invisible, may cover a visible control"],
  [PARKED_REASON, "Its CSS tooltip shows only on hover or focus"],
  [UNSURE_REASON, "Its name may come from shadow DOM"],
  [TOOLTIP_REASON, "Tooltip text often arrives on open"],
  [STATUS_REASON, "Often described by nearby text"],
  [BLANK_REASON, "Named by a blank space, not its title"],
  [UNLOADED_REASON, UNLOADED_LINE],
  [LATER_REASON, "Its content loads later"],
  [TITLE_REASON, "Its icon has a title that some browsers skip"],
  [GLYPH_REASON, GLYPH_LINE],
  [CROSS_ROOT_REASON, "Its label is outside its shadow root"],
]);

const spokenOf = (issue: Issue): string => {
  const role = String(issue.data?.role);

  return SPOKEN.get(role) ?? role;
};

const takesLabel = (issue: Issue): boolean =>
  LABELED_ROLES.has(String(issue.data?.role)) &&
  FIELD_TAGS.has(issue.el.localName);

const reviewLine = (issue: Issue): string =>
  REVIEW_LINES.get(issue.reason ?? "") ??
  `Read as just “${spokenOf(issue)}”, often fine`;

const certainLine = (issue: Issue): string => {
  const role = String(issue.data?.role);

  if (role === "frame") {
    return "Screen readers list frames by title";
  }

  if (role === "image map area") {
    const area = String(issue.data?.attribute).replace("area", "Area");
    const href = String(issue.data?.href ?? "");
    const leads = `${area}, leads to ${href}`;

    return href === "" || leads.length > LINE_MAX
      ? `${area} is read as just “link”`
      : leads;
  }

  if (issue.data?.glyph === "yes") {
    return GLYPH_LINE;
  }

  if (takesLabel(issue) && domIdOf(issue.el) === "") {
    return "Give it an id, then point a label at it";
  }

  return `Read as just “${spokenOf(issue)}”`;
};

const value = (): string => "no name";

const fix = (issue: Issue): Fix => {
  const role = String(issue.data?.role);

  if (takesLabel(issue)) {
    return {
      code: `<label for="${domIdOf(issue.el) || "id"}">…</label>`,
      text: "add a visible label that points at the field",
    };
  }

  if (LABELED_ROLES.has(role)) {
    return {
      code: 'aria-labelledby="…"',
      text: "point aria-labelledby at the id of its visible label",
    };
  }

  if (role === "frame") {
    return { code: 'title="…"', text: "give the frame a title" };
  }

  if (role === "image map area") {
    return {
      code: 'alt="…"',
      text: "describe where the area leads in its alt",
    };
  }

  return {
    code: 'aria-label="…"',
    text: "give it a visible label or an aria-label",
  };
};

const card = (issue: Issue): CardCopy => {
  if (issue.reason === HIDDEN_WORDS_REASON) {
    return {
      line: HIDDEN_WORDS_LINE,
      sheet: [note("check that the text shows up")],
    };
  }

  if (issue.tier === "review") {
    return {
      line: reviewLine(issue),
      sheet: [code("+", 'aria-label="…"')],
    };
  }

  return {
    line: certainLine(issue),
    sheet: [code("+", String(fix(issue).code))],
  };
};

const evidence = (issue: Issue): Evidence => {
  if (issue.data?.area !== undefined) {
    return {
      kind: "pairs",
      pairs: [
        ["area", String(issue.data.area)],
        ["href", String(issue.data.href)],
        ["which", String(issue.data.attribute)],
        ["image", describe(issue.el)],
      ],
    };
  }

  return {
    kind: "pairs",
    pairs: [
      ["role", String(issue.data?.role)],
      ["where", describe(issue.el)],
    ],
  };
};

const name: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Name?",
    family: "names",
    gate: { attrs: ["role"], tags: NAME_TAGS },
    help: "screen readers announce an unnamed control as just its role. add a label, visible text or aria-label.",
    id: RULE_ID,
    label: "no name",
    level: "a",
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "interactive element has no accessible name",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { name };
