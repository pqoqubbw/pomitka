import { DOC } from "../core/doc";
import { describe, isAriaHidden, isRendered, textOf } from "../core/dom";
import { attrOf, closestOf, matchesOf } from "../core/el";
import { SNIPPET_LENGTH } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

const RULE_ID = "live-region-filled";

const LIVE =
  '[role~="status" i], [role~="log" i], [aria-live="polite" i], [aria-live="assertive" i]';

const ANY_LIVE =
  '[aria-live]:not([aria-live="off" i]), [role~="status" i], [role~="alert" i], [role~="log" i], [role~="marquee" i], [role~="timer" i], output';

const ALERT = '[role~="alert" i], [role~="alertdialog" i]';

const MIN_TEXT = 2;

const MAX_TEXT = 300;

const MAX_ELEMENTS = 40;

const SPACE = /\s+/gu;

const BUSY = /^(?:loading|please wait|processing|saving|sending|searching)\b/iu;

const normal = (text: string): string => text.replaceAll(SPACE, " ").trim();

const isSmall = (el: Element): boolean =>
  normal(el.textContent ?? "").length <= MAX_TEXT &&
  el.querySelectorAll("*").length <= MAX_ELEMENTS;

const regionsIn = (el: Element): Element[] => [
  ...(matchesOf(el, LIVE) ? [el] : []),
  ...el.querySelectorAll(LIVE),
];

const isSilentFilled = (region: Element): boolean => {
  const text = normal(region.textContent ?? "");

  return (
    !matchesOf(region, ALERT) &&
    attrOf(region, "aria-busy")?.trim().toLowerCase() !== "true" &&
    text.length >= MIN_TEXT &&
    !BUSY.test(text) &&
    !isAriaHidden(region) &&
    isRendered(region)
  );
};

const watch = (ctx: LiveContext): (() => void) => {
  const reported = new WeakSet<Element>();

  const consider = (added: Element, parent: Node): void => {
    if (ctx.isOwn(added) || !added.isConnected) {
      return;
    }

    const regions = regionsIn(added);

    if (
      regions.length === 0 ||
      (parent instanceof Element && closestOf(parent, ANY_LIVE) !== null) ||
      !isSmall(added)
    ) {
      return;
    }

    for (const region of regions) {
      if (
        reported.has(region) ||
        closestOf(region, ALERT) !== null ||
        !isSilentFilled(region)
      ) {
        continue;
      }

      reported.add(region);

      ctx.report(region, RULE_ID, {
        data: { text: textOf(region, SNIPPET_LENGTH), where: describe(region) },
        reason:
          "screen readers often skip a message that arrives inside a new live region",
        rule: RULE_ID,
        tier: "review",
      });
    }
  };

  const observer = new MutationObserver(
    ctx.guard((records: MutationRecord[]): void => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) {
            consider(node, record.target);
          }
        }
      }
    })
  );

  observer.observe(DOC.documentElement(ctx.doc), {
    childList: true,
    subtree: true,
  });

  return () => {
    observer.disconnect();
  };
};

const headline = (): string => "live region arrives with its message";

const NAMED_ROLES = ["status", "log"];

const card = (issue: Issue): CardCopy => {
  const { el } = issue;
  const role = (attrOf(el, "role") ?? "").trim().toLowerCase().split(SPACE);
  const named = NAMED_ROLES.find((each) => role.includes(each));
  const live = (attrOf(el, "aria-live") ?? "").trim().toLowerCase();
  const marker =
    named === undefined ? `aria-live="${live}"` : `role="${named}"`;
  const text = String(issue.data?.text ?? "").replaceAll('"', '\\"');

  return {
    line: "Screen readers often skip it",
    sheet: [
      {
        kind: "code",
        sign: "+",
        text: `<${el.localName} ${marker}></${el.localName}>`,
      },
      { kind: "note", text: "mount on load, then later:" },
      {
        kind: "code",
        sign: "+",
        text: `${named ?? "region"}.textContent = "${text}"`,
      },
    ],
  };
};

const value = (): string => "added already filled";

const fix = (): Fix => ({
  code: '<div role="status"></div>\n<!-- later -->\nstatus.textContent = "saved"',
  text: "render the empty live region when the page loads and only change its text, or use role=alert for urgent messages",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["message", String(issue.data?.text)],
    ["region", String(issue.data?.where)],
    ["inserted", "with the text already inside"],
  ],
});

const liveRegionFilled: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Live region?",
    family: "aria",
    help: "screen readers watch live regions that already exist. a region added together with its message is often skipped, so the status never reaches people who cannot see it.",
    id: RULE_ID,
    label: "live region",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "live region is added with its message inside",
    wcag: "4.1.3",
  },
  scope: "live",
  value,
  watch,
};

export { liveRegionFilled };
