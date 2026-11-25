import { parseColor, toHex } from "../core/color";
import { IMPROVE_CATEGORIES } from "../core/improve";
import { evidenceOf, fixOf, valueOf } from "../report/describe";
import type { Evidence, Fix, Issue, Rule, Target } from "../types";
import { isFine } from "./answered";
import { CATEGORIES, sentence } from "./category";
import type { Kind, RuleGroup } from "./category";
import { h } from "./dom";
import type { Attrs } from "./dom";
import { iconOf, markOf, svgOf } from "./icons";
import type { Icon } from "./icons";
import type { Theme } from "./palette";
import { understandingOf } from "./wcag";

type Bucket = "certain" | "review" | "improve" | "ignored";

type Page = "main" | "wcag" | "improve" | "agents";

type Command = "init" | "check" | "verify";

type MainModel = {
  version: string;
  theme: Theme;
  level: Target;
  locked: boolean;
  rings: boolean;
  wcag: number;
  improve: number;
};

type CardEntry = { issue: Issue; rule: Rule | undefined; kind: Kind };

type CardModel = {
  entries: readonly CardEntry[];
  where: readonly string[];
  copied: boolean;
  page: number;
};

const KIND_NAMES: Record<Kind, string> = {
  aria: "ARIA",
  contrast: "Contrast",
  focus: "Focus",
  input: "Input",
  layout: "Layout",
  links: "Links",
  media: "Media",
  modes: "Modes",
  motion: "Motion",
  names: "Names",
  page: "Page",
  pointer: "Pointer",
  structure: "Structure",
  targets: "Targets",
  touch: "Touch",
};
const BUCKETS: readonly Bucket[] = ["certain", "review", "improve", "ignored"];
const BUCKET_NAMES: Record<Bucket, string> = {
  certain: "To fix",
  ignored: "Ignored",
  improve: "To improve",
  review: "To check",
};
const BUCKET_ICONS: Record<Bucket, Icon> = {
  certain: "fix",
  ignored: "ignored",
  improve: "diamond",
  review: "unsure",
};
const GROUP_ROWS: Record<
  "wcag" | "improve",
  readonly (readonly [Kind, RuleGroup])[]
> = {
  improve: IMPROVE_CATEGORIES.map((kind) => [kind, `improve-${kind}`] as const),
  wcag: CATEGORIES.map((kind) => [kind, kind] as const),
};
const PAGE_TITLES: Record<"wcag" | "improve", string> = {
  improve: "Improve checks",
  wcag: "WCAG checks",
};
const COMMANDS: readonly (readonly [Icon, string, Command])[] = [
  ["plus", "Set up for agents", "init"],
  ["search", "Check this page", "check"],
  ["refresh", "Confirm fixes", "verify"],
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

  return h("div", { class: "diff", "data-key": "diff" }, ...lines);
};

const factsOf = (evidence: Evidence): HTMLElement | null => {
  if (evidence.kind !== "pairs") {
    return null;
  }

  return h(
    "dl",
    { class: "facts s12", "data-key": "facts" },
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
  const block = h(
    "div",
    { class: "finding", "data-key": `finding:${issue.key}` },
    say
  );

  if (!rule) {
    return block;
  }

  const evidence = evidenceOf(issue, rule);
  const fix = fixOf(issue, rule);
  const text = sayOf(issue, evidence);

  if (text !== "") {
    say.append(h("p", { "data-key": "why" }, sentence(text)));
  }

  if (isFine(issue)) {
    return block;
  }

  if (fix.code === undefined || ratioIn(fix.text) === null) {
    say.append(h("p", { "data-key": "fix" }, sentence(fix.text)));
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

const answerView = (issue: Issue): HTMLElement | null => {
  if (isFine(issue)) {
    return h(
      "div",
      {
        class: "answer",
        "data-answer": "fine",
        "data-key": `line:${issue.key}`,
      },
      iconOf("ignored", 14),
      h("span", {}, "Ignored, not counted"),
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

  if (issue.tier === "certain") {
    return null;
  }

  return h(
    "div",
    { class: "answer", "data-key": `line:${issue.key}` },
    iconOf(issue.tier === "improve" ? "improve" : "unsure", 14),
    h("span", {}, "Looks fine on your page?"),
    button(
      {
        "data-act": "answer",
        "data-answer": "fine",
        "data-issue": issue.key,
        "data-key": `answer:${issue.key}:fine`,
      },
      "Ignore"
    )
  );
};

const headView = (
  bucket: Bucket | null,
  count: string,
  back: boolean
): HTMLElement => {
  const title = h("b", {}, bucket === null ? "Findings" : BUCKET_NAMES[bucket]);
  const tail = bucket === null ? null : h("span", { class: "tail" }, count);

  return h(
    "div",
    { class: "top" },
    back
      ? button(
          {
            "aria-label": `Back to findings from ${bucket === null ? "Findings" : BUCKET_NAMES[bucket]} ${count}`,
            class: "top-row",
            "data-act": "home",
            "data-back": "true",
            "data-key": "home",
          },
          markOf("back"),
          title,
          tail
        )
      : h("div", { class: "top-row", "data-back": "false" }, title, tail)
  );
};

const bucketView = (bucket: Bucket, count: string): HTMLElement =>
  button(
    {
      class: "bucket",
      "data-act": "bucket",
      "data-bucket": bucket,
      "data-key": `bucket:${bucket}`,
    },
    iconOf(BUCKET_ICONS[bucket], 14),
    h("span", { class: "grow cut" }, BUCKET_NAMES[bucket]),
    h("span", { class: "trail" }, h("span", {}, count), markOf("next"))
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

const busyView = (text: string): HTMLElement => {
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
    text
  );
};

const emptyView = (title: string, detail: string): HTMLElement =>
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
      h("span", { class: "s12 dim" }, detail)
    )
  );

const checkedText = (checked: number): string =>
  `${NUMBER.format(checked)} elements checked`;

const reserveView = (text: string, room: string, kind: string): HTMLElement =>
  h(
    "span",
    { class: `reserve ${kind}`.trim() },
    h("span", {}, text),
    h("span", { "aria-hidden": "true" }, room)
  );

const copyView = (act: string, copied: boolean): HTMLElement =>
  button(
    { "aria-live": "polite", class: "copy", "data-act": act, "data-key": act },
    iconOf(copied ? "check" : "copy", 14),
    reserveView(copied ? "Copied" : "Copy prompt", "Copy prompt", "")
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

const levelName = (level: Target): string => (level === "aaa" ? "AAA" : "AA");

const levelTrail = (model: MainModel): HTMLElement =>
  h(
    "span",
    { class: "trail" },
    h(
      "span",
      { class: "slot" },
      h("span", { class: "value" }, levelName(model.level))
    ),
    model.locked ? iconOf("lock", 12) : markOf("updown")
  );

const pagesTrail = (on: number, total: number): HTMLElement =>
  h(
    "span",
    { class: "trail" },
    on === 0 ? "None" : `${on} of ${total}`,
    markOf("next")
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
      ? {
          "aria-disabled": "true",
          "aria-label": `WCAG level, ${levelName(model.level)}, locked`,
          "data-key": "main:level",
        }
      : {
          "aria-label": `WCAG level, ${levelName(model.level)}`,
          "data-act": "level",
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
  rowView("rules", "WCAG checks", pagesTrail(model.wcag, CATEGORIES.length), {
    "data-act": "page",
    "data-key": "main:wcag",
    "data-page": "wcag",
  }),
  rowView(
    "improve",
    "Improve checks",
    pagesTrail(model.improve, IMPROVE_CATEGORIES.length),
    { "data-act": "page", "data-key": "main:improve", "data-page": "improve" }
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

const backView = (title: string): HTMLElement =>
  button(
    {
      "aria-label": `Back from ${title}`,
      class: "back-head",
      "data-act": "back",
      "data-key": "back",
    },
    markOf("back"),
    h("b", {}, title)
  );

const groupsView = (
  page: "wcag" | "improve",
  off: ReadonlySet<RuleGroup>
): HTMLElement[] => [
  backView(PAGE_TITLES[page]),
  ...GROUP_ROWS[page].map(([kind, group]) => {
    const isOff = off.has(group);

    return rowView(
      kind,
      KIND_NAMES[kind],
      h(
        "span",
        { class: "trail" },
        isOff ? "Off" : h("span", { class: "hint" }, "Off")
      ),
      {
        "aria-checked": String(!isOff),
        "data-act": "rule",
        "data-category": group,
        "data-key": `rule:${group}`,
        "data-off": String(isOff),
        role: "switch",
      }
    );
  }),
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
        reserveView(
          copied === command ? "copied" : command,
          copied === command ? command : "copied",
          "mono"
        ),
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
      role: "dialog",
    },
    h("div", { class: "page", "data-key": `page:${page}` }, ...children)
  );

const stepView = (step: -1 | 1, disabled: boolean): HTMLElement =>
  button(
    {
      "aria-label": step === 1 ? "Next finding" : "Previous finding",
      class: "step",
      "data-act": "card-page",
      "data-key": step === 1 ? "card:next" : "card:prev",
      "data-step": String(step),
      disabled,
    },
    markOf(step === 1 ? "next" : "back")
  );

const pagerView = (page: number, count: number): HTMLElement =>
  h(
    "span",
    { class: "pager" },
    stepView(-1, page === 0),
    h(
      "span",
      { "aria-live": "polite" },
      `${NUMBER.format(page + 1)} of ${NUMBER.format(count)}`
    ),
    stepView(1, page === count - 1)
  );

const tierBadge = (issue: Issue): HTMLElement | null => {
  if (issue.tier === "certain") {
    return null;
  }

  const improve = issue.tier === "improve";

  return h(
    "span",
    { class: "badge", "data-kind": improve ? "improve" : "unsure" },
    iconOf(improve ? "improve" : "unsure", 14),
    improve ? "Improve" : "Unsure"
  );
};

const headOf = (model: CardModel): HTMLElement => {
  const single = model.entries.length === 1;
  const current = model.entries[model.page] ?? model.entries[0];
  const kind = current
    ? h(
        "span",
        { class: "badge" },
        iconOf(current.kind, 14),
        KIND_NAMES[current.kind]
      )
    : null;
  const tier = current ? tierBadge(current.issue) : null;

  if (single) {
    return h(
      "div",
      { class: "card-head" },
      h(
        "div",
        { class: "badges" },
        kind,
        current ? linkOf(criterionOf(current.issue, current.rule)) : null
      ),
      tier
    );
  }

  return h(
    "div",
    { class: "card-head" },
    h("div", { class: "badges" }, kind, tier),
    pagerView(model.page, model.entries.length)
  );
};

const cardView = (model: CardModel, key: string): HTMLElement => {
  const [first] = model.entries;
  const single = model.entries.length === 1;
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
      role: "dialog",
    },
    headOf(model),
    h(
      "div",
      { class: "card-body", "data-key": "body" },
      ...model.entries
        .slice(model.page, model.page + 1)
        .flatMap((entry) => [
          blockOf(entry.issue, entry.rule, single),
          answerView(entry.issue),
        ])
    ),
    model.entries.every((entry) => isFine(entry.issue))
      ? null
      : h(
          "div",
          { class: "card-foot", "data-key": "foot" },
          where,
          copyView("copy-card", model.copied)
        )
  );
};

const pageChipView = (
  issue: Issue,
  icon: Icon,
  text: string,
  tier: Issue["tier"]
): HTMLElement =>
  button(
    {
      class: "page-chip",
      "data-act": "page-chip",
      "data-issue": issue.key,
      "data-key": `page:${issue.key}`,
      "data-tier": tier,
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

export type { Bucket, CardModel, Command, Page };
export {
  BUCKETS,
  agentsView,
  bucketView,
  busyView,
  checkingText,
  cardView,
  copyView,
  checkedText,
  emptyView,
  groupsView,
  headView,
  mainView,
  marksView,
  pageChipView,
  placeView,
  problemView,
  settingsView,
  spacerView,
  titleOf,
};
