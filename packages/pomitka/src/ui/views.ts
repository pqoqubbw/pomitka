import { parseColor, toHex } from "../core/color";
import { evidenceOf, fixOf, valueOf } from "../report/describe";
import type { Answer, Evidence, Fix, Issue, Rule, Target } from "../types";
import { CATEGORIES, sentence } from "./category";
import type { Category } from "./category";
import { h } from "./dom";
import { iconOf, markOf, svgOf } from "./icons";
import type { Icon } from "./icons";
import type { Theme } from "./palette";
import { understandingOf } from "./wcag";

type Attrs = Record<string, string | undefined>;

type Tab = "certain" | "review";

type Page = "main" | "rules" | "agents" | "coverage";
type CoverageKind = "fails" | "check" | "clean" | "person";
type CoverageRow = { sc: string; title: string; count: number };
type CoverageModel = Record<CoverageKind, readonly CoverageRow[]>;

type Command = "init" | "check" | "verify";

type MainModel = {
  version: string;
  theme: Theme;
  level: Target;
  locked: boolean;
  menu: boolean;
  rings: boolean;
  on: number;
  covered: string;
};

type CardEntry = { issue: Issue; rule: Rule | undefined };

type CardModel = {
  entries: readonly CardEntry[];
  categories: readonly Category[];
  where: readonly string[];
  copied: boolean;
};

const CATEGORY_NAMES: Record<Category, string> = {
  aria: "ARIA",
  contrast: "Contrast",
  focus: "Focus",
  names: "Names",
  page: "Page",
  structure: "Structure",
  targets: "Targets",
};
const COMMANDS: readonly (readonly [Icon, string, Command])[] = [
  ["plus", "Set up for agents", "init"],
  ["search", "Check this page", "check"],
  ["refresh", "Confirm fixes", "verify"],
];
const LEVELS: readonly (readonly [Target, string, string])[] = [
  ["aa", "AA", "Most laws"],
  ["aaa", "AAA", "Strictest"],
];
const NUMBER = new Intl.NumberFormat("en-US");

const button = (attrs: Attrs, ...children: (Node | string | null)[]) =>
  h("button", { type: "button", ...attrs }, ...children);

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const ratioIn = (text: string): string | null =>
  /(?<ratio>\d+(?:\.\d+)?:1)\s*$/u.exec(text)?.groups?.ratio ?? null;

const titleOf = (issue: Issue, rule: Rule | undefined): string =>
  sentence(rule ? rule.meta.title : issue.rule);

const linkOf = (criterion: string): HTMLElement | null => {
  const href = understandingOf(criterion);

  if (href === null) {
    return null;
  }

  return h(
    "a",
    { class: "link", href, rel: "noopener noreferrer", target: "_blank" },
    `WCAG ${criterion}`
  );
};

const criterionOf = (issue: Issue, rule: Rule | undefined): string =>
  (issue.wcag ?? rule?.meta.wcag ?? "").trim();

const swatchOf = (color: string): HTMLElement => {
  const node = h("i", { class: "swatch" });

  node.style.background = color;

  return node;
};

const sayOf = (issue: Issue, evidence: Evidence): string => {
  if (issue.tier === "review") {
    return issue.reason ?? "";
  }

  if (evidence.kind === "text") {
    return evidence.text;
  }

  return evidence.kind === "swatch" ? evidence.lines.join(", ") : "";
};

const diffOf = (
  issue: Issue,
  rule: Rule,
  evidence: Evidence,
  fix: Fix
): HTMLElement | null => {
  if (fix.code === undefined) {
    return null;
  }

  const lines: HTMLElement[] = [];

  if (evidence.kind === "swatch") {
    lines.push(
      h(
        "div",
        {},
        h("span", { class: "mono sign minus" }, "\u2212"),
        swatchOf(evidence.fg),
        h("span", { class: "mono code" }, `color: ${hexOf(evidence.fg)};`),
        h("span", { class: "mono minus" }, valueOf(issue, rule))
      )
    );
  }

  const ratio = ratioIn(fix.text);

  lines.push(
    h(
      "div",
      {},
      h("span", { class: "mono sign plus" }, "+"),
      fix.swatch === undefined ? null : swatchOf(fix.swatch),
      h("span", { class: "mono code" }, fix.code),
      ratio === null ? null : h("span", { class: "mono plus" }, ratio)
    )
  );

  return h("div", { class: "diff" }, ...lines);
};

const factsOf = (evidence: Evidence): HTMLElement | null => {
  if (evidence.kind !== "pairs") {
    return null;
  }

  return h(
    "dl",
    { class: "facts s12" },
    ...evidence.pairs.flatMap(([key, value]) => [
      h("dt", {}, key),
      h("dd", { class: "mono" }, value),
    ])
  );
};

const blockOf = (
  issue: Issue,
  rule: Rule | undefined,
  single: boolean
): HTMLElement => {
  const title = h(
    "div",
    { class: "title" },
    h("b", {}, titleOf(issue, rule)),
    single ? null : linkOf(criterionOf(issue, rule))
  );
  const say = h("div", { class: "say" }, title);
  const block = h("div", { class: "finding" }, say);

  if (!rule) {
    return block;
  }

  const evidence = evidenceOf(issue, rule);
  const fix = fixOf(issue, rule);
  const text = sayOf(issue, evidence);

  if (text !== "") {
    say.append(h("p", {}, sentence(text)));
  }

  if (fix.code === undefined || ratioIn(fix.text) === null) {
    say.append(h("p", {}, sentence(fix.text)));
  }

  const diff = diffOf(issue, rule, evidence, fix);
  const facts = factsOf(evidence);

  if (diff) {
    block.append(diff);
  }

  if (facts) {
    block.append(facts);
  }

  return block;
};

const ANSWERED: Record<Answer, string> = {
  bug: "Marked as a bug",
  fine: "Marked fine",
};

const answerView = (issue: Issue): HTMLElement | null => {
  if (issue.answered !== undefined) {
    return h(
      "div",
      { class: "answer", "data-answer": issue.answered },
      issue.answered === "fine"
        ? iconOf("check", 14)
        : h("i", { class: "dot" }),
      h("span", {}, ANSWERED[issue.answered]),
      button(
        {
          "data-act": "answer",
          "data-answer": "",
          "data-issue": issue.key,
          "data-key": `answer:${issue.key}:undo`,
        },
        "Undo"
      )
    );
  }

  if (issue.tier !== "review") {
    return null;
  }

  return h(
    "div",
    { class: "answer" },
    h("span", {}, "Is it a real problem?"),
    ...(
      [
        ["fine", "It's fine"],
        ["bug", "It's a bug"],
      ] as const
    ).map(([value, label]) =>
      button(
        {
          "data-act": "answer",
          "data-answer": value,
          "data-issue": issue.key,
          "data-key": `answer:${issue.key}:${value}`,
        },
        label
      )
    )
  );
};

const tipView = (text: string): HTMLElement =>
  h("div", { "aria-hidden": "true", class: "tip", "data-key": "tip" }, text);

const tabsView = (tab: Tab, certain: string, review: string): HTMLElement =>
  h(
    "div",
    { class: "tabs", role: "tablist" },
    ...(
      [
        ["certain", "To fix", certain],
        ["review", "To check", review],
      ] as const
    ).map(([name, label, count]) =>
      button(
        {
          "aria-selected": String(tab === name),
          class: "tab",
          "data-act": "tab",
          "data-key": `tab:${name}`,
          "data-tab": name,
          role: "tab",
        },
        h("span", {}, label),
        h("span", {}, count)
      )
    )
  );

const problemView = (
  id: string,
  icon: Icon,
  title: string,
  count: string,
  open: boolean
): HTMLElement =>
  button(
    {
      "aria-expanded": String(open),
      class: "problem",
      "data-act": "problem",
      "data-key": `problem:${id}`,
      "data-problem": id,
    },
    iconOf(icon, 14),
    h("span", { class: "grow cut" }, title),
    h("span", { class: "tail" }, count),
    iconOf("down", 12, "icon chev")
  );

const placeView = (issue: Issue, place: string, value: string): HTMLElement =>
  button(
    {
      class: "place",
      "data-act": "place",
      "data-issue": issue.key,
      "data-key": `place:${issue.key}`,
      "data-problem": issue.rule,
      "data-tier": issue.tier,
    },
    h("span", { class: "mono dim grow cut" }, place),
    value === "" ? null : h("span", { class: "mono value cut" }, value)
  );

const spacerView = (): HTMLElement => h("div", { class: "gap4" });

const checkingText = (checked: number): string =>
  `Checking the page, ${NUMBER.format(checked)} elements so far`;

const busyView = (): HTMLElement => {
  const svg = svgOf("svg", {
    "aria-hidden": "true",
    class: "icon",
    height: "14",
    viewBox: "0 0 16 16",
    width: "14",
  });

  svg.append(
    svgOf("circle", {
      class: "ring",
      cx: "8",
      cy: "8",
      fill: "none",
      r: "5.75",
      "stroke-width": "1.5",
    }),
    svgOf("path", {
      class: "arc",
      d: "M8 2.25A5.75 5.75 0 0 1 13.75 8",
      fill: "none",
      "stroke-width": "1.5",
    })
  );

  return h(
    "div",
    { class: "busy", "data-busy": "", role: "status" },
    svg,
    "Checking the page"
  );
};

const emptyView = (title: string, checked: number): HTMLElement =>
  h(
    "div",
    { class: "empty", role: "status" },
    h(
      "div",
      { "aria-hidden": "true", class: "dots" },
      ...CATEGORIES.map(() => h("i"))
    ),
    h(
      "div",
      { class: "words" },
      h("span", {}, title),
      h(
        "span",
        { class: "s12 dim" },
        `${NUMBER.format(checked)} elements checked`
      )
    )
  );

const copyView = (act: string, copied: boolean): HTMLElement =>
  button(
    { "aria-live": "polite", class: "copy", "data-act": act, "data-key": act },
    iconOf(copied ? "check" : "copy", 14),
    copied ? "Copied" : "Copy prompt"
  );

const rowView = (
  icon: Icon,
  label: string,
  trail: Node | null,
  attrs: Attrs | null
): HTMLElement => {
  const children = [
    iconOf(icon, 14),
    h("span", { class: "grow cut" }, label),
    trail,
  ];

  return attrs === null
    ? h("div", { class: "row" }, ...children)
    : button({ class: "row", ...attrs }, ...children);
};

const levelTrail = (model: MainModel): HTMLElement =>
  h(
    "span",
    { class: "trail" },
    model.level === "aaa" ? "AAA" : "AA",
    model.locked ? iconOf("lock", 12) : markOf("updown")
  );

const mainView = (model: MainModel): HTMLElement[] => [
  h(
    "div",
    { class: "head" },
    h(
      "div",
      { class: "brand" },
      h("b", {}, "pomitka"),
      h("span", { class: "s12 dim" }, model.version)
    ),
    button(
      {
        "aria-label": model.theme === "light" ? "Dark theme" : "Light theme",
        class: "square",
        "data-act": "theme",
        "data-key": "main:theme",
      },
      iconOf(model.theme === "light" ? "sun" : "moon", 14)
    )
  ),
  rowView(
    "level",
    "WCAG level",
    levelTrail(model),
    model.locked
      ? null
      : {
          "aria-expanded": String(model.menu),
          "aria-haspopup": "menu",
          "data-act": "menu",
          "data-key": "main:level",
        }
  ),
  rowView(
    "rings",
    "Show rings",
    h("span", { class: "switch", "data-on": String(model.rings) }, h("i")),
    {
      "aria-checked": String(model.rings),
      "data-act": "rings",
      "data-key": "main:rings",
      role: "switch",
    }
  ),
  rowView(
    "rules",
    "Rules",
    h(
      "span",
      { class: "trail" },
      model.on === 0 ? "None" : `${model.on} of ${CATEGORIES.length}`,
      markOf("next")
    ),
    { "data-act": "page", "data-key": "main:rules", "data-page": "rules" }
  ),
  rowView(
    "check",
    "WCAG coverage",
    h("span", { class: "trail" }, model.covered, markOf("next")),
    {
      "data-act": "page",
      "data-key": "main:coverage",
      "data-page": "coverage",
    }
  ),
  rowView("agents", "Agents and CLI", markOf("next"), {
    "data-act": "page",
    "data-key": "main:agents",
    "data-page": "agents",
  }),
  rowView("hide", "Hide pomitka", null, {
    "data-act": "hide",
    "data-key": "main:hide",
  }),
];

const menuView = (level: Target): HTMLElement =>
  h(
    "div",
    { class: "menu", "data-key": "menu", role: "menu" },
    ...LEVELS.map(([value, label, note]) =>
      button(
        {
          "aria-checked": String(level === value),
          class: "row",
          "data-act": "level",
          "data-key": `level:${value}`,
          "data-level": value,
          role: "menuitemradio",
        },
        h(
          "span",
          { class: "tick" },
          level === value ? iconOf("check", 14) : null
        ),
        h("span", { class: "grow" }, label),
        h("small", {}, note)
      )
    )
  );

const backView = (title: string): HTMLElement =>
  button(
    {
      "aria-label": `Back from ${title}`,
      class: "back-head",
      "data-act": "back",
      "data-key": "back",
    },
    h("span", { class: "square" }, markOf("back")),
    h("b", {}, title)
  );

const rulesView = (off: ReadonlySet<Category>): HTMLElement[] => [
  backView("Rules"),
  ...CATEGORIES.map((category) => {
    const isOff = off.has(category);

    return rowView(
      category,
      CATEGORY_NAMES[category],
      h(
        "span",
        { class: "trail" },
        h("span", { class: "hint" }, "Off"),
        h("span", { class: "state" }, isOff ? "Off" : "")
      ),
      {
        "aria-checked": String(!isOff),
        "data-act": "rule",
        "data-category": category,
        "data-key": `rule:${category}`,
        "data-off": String(isOff),
        role: "switch",
      }
    );
  }),
];

const COVERAGE_GROUPS: readonly (readonly [CoverageKind, string])[] = [
  ["fails", "Fails"],
  ["check", "To check"],
  ["clean", "No problems found"],
  ["person", "Only a person can check"],
];

const coverageRowView = (row: CoverageRow, kind: CoverageKind): HTMLElement =>
  h(
    "a",
    {
      class: "row cover",
      "data-key": `sc:${row.sc}`,
      "data-kind": kind,
      href: understandingOf(row.sc) ?? undefined,
      rel: "noreferrer",
      target: "_blank",
    },
    h("span", { class: "mono sc" }, row.sc),
    h("span", { class: "grow cut" }, row.title),
    kind === "fails" || kind === "check"
      ? h("span", { class: "trail" }, NUMBER.format(row.count))
      : null
  );

const coverageView = (model: CoverageModel): HTMLElement[] => [
  backView("WCAG coverage"),
  h(
    "div",
    { class: "cover-list" },
    ...COVERAGE_GROUPS.flatMap(([kind, label]) =>
      model[kind].length === 0
        ? []
        : [
            h(
              "div",
              { class: "cover-head" },
              h("span", {}, label),
              h("span", {}, NUMBER.format(model[kind].length))
            ),
            ...model[kind].map((row) => coverageRowView(row, kind)),
          ]
    )
  ),
];

const agentsView = (copied: Command | null): HTMLElement[] => [
  backView("Agents and CLI"),
  ...COMMANDS.map(([icon, label, command]) =>
    rowView(
      icon,
      label,
      h(
        "span",
        { class: "trail wide" },
        h("span", { class: "mono" }, copied === command ? "copied" : command),
        iconOf(copied === command ? "check" : "copy", 14)
      ),
      {
        "aria-label": `${label}, copies npx pomitka ${command}`,
        "data-act": "cli",
        "data-command": command,
        "data-key": `cli:${command}`,
      }
    )
  ),
];

const settingsView = (
  page: Page,
  children: readonly HTMLElement[]
): HTMLElement =>
  h(
    "div",
    {
      "aria-label": "pomitka settings",
      class: "panel settings",
      "data-key": "panel:settings",
      "data-panel": "settings",
      role: "dialog",
    },
    h("div", { class: "page", "data-key": `page:${page}` }, ...children)
  );

const cardView = (model: CardModel, key: string): HTMLElement => {
  const [first] = model.entries;
  const single = model.entries.length === 1;
  const badges = h(
    "div",
    { class: "badges" },
    ...model.categories.map((category) =>
      h(
        "span",
        { class: "badge" },
        iconOf(category, 14),
        CATEGORY_NAMES[category]
      )
    )
  );

  if (model.entries.every((entry) => entry.issue.tier === "review")) {
    badges.append(
      h(
        "span",
        { class: "badge", "data-kind": "unsure" },
        iconOf("unsure", 14),
        "Unsure"
      )
    );
  }

  const where = h("div", { class: "where" });

  for (const [index, part] of model.where.entries()) {
    if (index > 0) {
      where.append(h("span", {}, "in"));
    }

    where.append(h("code", { class: "mono" }, part));
  }

  return h(
    "div",
    {
      "aria-label": first ? titleOf(first.issue, first.rule) : "finding",
      class: "panel card",
      "data-key": key,
      "data-panel": "card",
      role: "dialog",
    },
    h(
      "div",
      { class: "card-head" },
      badges,
      single && first ? linkOf(criterionOf(first.issue, first.rule)) : null
    ),
    ...model.entries.flatMap((entry) => [
      blockOf(entry.issue, entry.rule, single),
      answerView(entry.issue),
    ]),
    h("div", { class: "card-foot" }, where, copyView("copy-card", model.copied))
  );
};

const pageChipView = (
  issue: Issue,
  icon: Category,
  text: string
): HTMLElement =>
  button(
    {
      class: "page-chip",
      "data-act": "page-chip",
      "data-issue": issue.key,
      "data-key": `page:${issue.key}`,
      "data-tier": issue.tier,
    },
    iconOf(icon, 12),
    text
  );

const marksView = (
  ring: string,
  chips: readonly HTMLElement[]
): HTMLElement => {
  const node = h("div", { class: "page-ring" });

  node.style.setProperty("--page-ring", ring);

  return h("div", {}, node, h("div", { class: "page-chips" }, ...chips));
};

export type { CardModel, Command, CoverageKind, CoverageModel, Page, Tab };
export {
  agentsView,
  coverageView,
  busyView,
  checkingText,
  cardView,
  copyView,
  emptyView,
  mainView,
  marksView,
  menuView,
  pageChipView,
  placeView,
  problemView,
  rulesView,
  settingsView,
  spacerView,
  tabsView,
  tipView,
  titleOf,
};
