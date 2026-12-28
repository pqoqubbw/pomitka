import { UNREAD, accessibleName } from "../core/accname";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import { WEB_PROTOCOLS } from "../core/keywords";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "target-blank";

const SAYS_NEW_TAB =
  /\b(?:new|separate|another)\s+(?:browser\s+)?(?:tab|window)\b|\bopens?\s+(?:in\s+)?(?:a\s+)?new\b|\bnew-(?:tab|window)\b/iu;

const ENGLISH = /^en(?:-|$)/iu;

const isAnchor = (el: Element): el is HTMLAnchorElement =>
  el.localName === "a" && "protocol" in el;

const isEnglish = (el: Element): boolean => {
  const scope = closestOf(el, "[lang]");

  return scope !== null && ENGLISH.test((attrOf(scope, "lang") ?? "").trim());
};

const describedBy = (el: Element, ctx: RuleContext): string =>
  (attrOf(el, "aria-describedby") ?? "")
    .split(/\s+/u)
    .filter(Boolean)
    .map((id) => ctx.byId(el, id)?.textContent ?? "")
    .join(" ");

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isAnchor(el) ||
    (attrOf(el, "target") ?? "").trim().toLowerCase() !== "_blank" ||
    !hasAttrOf(el, "href") ||
    hasAttrOf(el, "download") ||
    !WEB_PROTOCOLS.has(el.protocol) ||
    !isEnglish(el)
  ) {
    return null;
  }

  const { name, parked } = accessibleName(el);
  const said = [
    name,
    parked,
    attrOf(el, "title") ?? "",
    describedBy(el, ctx),
  ].join(" ");

  if (SAYS_NEW_TAB.test(said) || parked.includes(UNREAD)) {
    return null;
  }

  return { data: { name: name.trim() }, rule: RULE_ID, tier: "certain" };
};

const headline = (): string => "opens a new tab without saying so";

const value = (): string => "new tab";

const fix = (): Fix => ({
  code: '<span class="sr-only"> (opens in a new tab)</span>',
  text: "open it in the same tab, or say in its name that it opens a new tab",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["name", issue.data?.name === "" ? "none" : `"${issue.data?.name}"`],
    ["missing", "new tab or new window in its name"],
  ],
});

const card = (): CardCopy => ({
  line: "Said in its name",
  sheet: [
    code("+", '<span class="sr-only">'),
    code("+", "  (opens in a new tab)"),
    code("+", "</span>"),
    note('or drop target="_blank"'),
  ],
});

const targetBlank: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "page",
    gate: { attrs: ["target"] },
    help: 'a link that opens a new tab without saying so changes the context nobody asked for (WCAG F22). Open it in the same tab, or say "opens in a new tab" in its name. An icon is optional.',
    id: RULE_ID,
    label: "new tab link",
    level: "aaa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "link opens a new tab without warning",
    wcag: "3.2.5",
  },
  scope: "element",
  value,
};

export { targetBlank };
