import { accessibleName } from "../core/accname";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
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

const WEB_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

const SAYS_NEW_TAB =
  /\bnew\s+(?:browser\s+)?(?:tab|window)\b|\bopens?\s+(?:in\s+)?(?:a\s+)?new\b|\bnew-(?:tab|window)\b/iu;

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

  const { name } = accessibleName(el);
  const said = [name, attrOf(el, "title") ?? "", describedBy(el, ctx)].join(
    " "
  );

  if (SAYS_NEW_TAB.test(said)) {
    return null;
  }

  return { data: { name: name.trim() }, rule: RULE_ID, tier: "improve" };
};

const headline = (): string => "opens a new tab without saying so";

const value = (): string => "new tab";

const fix = (): Fix => ({
  code: '<span class="sr-only"> (opens in a new tab)</span>',
  text: "open it in the same tab, or say in its name that it opens a new tab and show an icon",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["name", issue.data?.name === "" ? "none" : `"${issue.data?.name}"`],
    ["missing", "new tab or new window in its name"],
  ],
});

const card = (): CardCopy => ({
  line: "Said in its name, add an icon too",
  sheet: [
    { kind: "code", sign: "+", text: '<span class="sr-only">' },
    { kind: "code", sign: "+", text: "  (opens in a new tab)" },
    { kind: "code", sign: "+", text: "</span>" },
    { kind: "note", text: 'or drop target="_blank"' },
  ],
});

const targetBlank: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-links",
    gate: { attrs: ["target"] },
    help: 'open it in the same tab, or say so: a visible icon and "opens in a new tab" in its name. rel="noopener" is no longer needed.',
    id: RULE_ID,
    label: "new tab link",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "link opens a new tab without warning",
    wcag: "",
  },
  scope: "element",
  value,
};

export { targetBlank };
