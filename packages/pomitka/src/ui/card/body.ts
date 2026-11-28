import { parseColor, toHex } from "../../core/color";
import { describe } from "../../core/dom";
import { evidenceOf, fixOf, valueOf } from "../../report/describe";
import type { CardCopy, Evidence, Issue, Rule, SheetRow } from "../../types";
import { sentence } from "../category";
import { h } from "../dom";

const MINUS = "−";
const RATIO = /(?<ratio>\d+(?:\.\d+)?:1)\s*$/u;
const TO_RATIO = /\s+to reach \d+(?:\.\d+)?:1\s*$/u;
const DECLARATION = /^[\w-]+:\s*(?<value>.+?);?$/u;
const WIDE = /^color\((?<space>[\w-]+) (?<channels>[^)]+)\)$/u;

const ratioIn = (text: string): string | undefined =>
  RATIO.exec(text)?.groups?.ratio;

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const valueText = (code: string): string => {
  const value = DECLARATION.exec(code)?.groups?.value ?? code;
  const wide = WIDE.exec(value)?.groups;

  return wide === undefined
    ? value
    : `${wide.space} ${(wide.channels ?? "").replaceAll(/\b0(?=\.)/gu, "")}`;
};

const sayOf = (issue: Issue, rule: Rule, evidence: Evidence): string => {
  if (issue.tier === "review") {
    return issue.reason ?? "";
  }

  return evidence.kind === "text" && evidence.text !== rule.meta.help
    ? evidence.text
    : "";
};

const fallbackOf = (issue: Issue, rule: Rule): CardCopy => {
  const evidence = evidenceOf(issue, rule);
  const fix = fixOf(issue, rule);
  const sheet: SheetRow[] = [];
  const say = sayOf(issue, rule, evidence);

  if (evidence.kind === "swatch") {
    sheet.push({
      kind: "code",
      ratio: ratioIn(valueOf(issue, rule)),
      sign: "-",
      swatch: evidence.fg,
      text: hexOf(evidence.fg),
    });
  } else if (evidence.kind === "pairs") {
    sheet.push(
      ...evidence.pairs.flatMap(([key, value]): SheetRow[] =>
        value === describe(issue.el)
          ? []
          : [{ kind: "code", sign: "", text: `${key}: ${value}` }]
      )
    );
  }

  if (fix.code !== undefined) {
    const swatch = fix.swatch !== undefined && evidence.kind === "swatch";

    sheet.push({
      kind: "code",
      ratio: swatch ? ratioIn(fix.text) : undefined,
      sign: "+",
      swatch: swatch ? fix.swatch : undefined,
      text: swatch ? valueText(fix.code) : fix.code,
    });
  }

  if (say !== "" && say !== fix.text && fix.code === undefined) {
    sheet.push({ kind: "note", text: fix.text });
  }

  return {
    line: sentence(say === "" ? fix.text.replace(TO_RATIO, "") : say),
    sheet,
  };
};

const copyOf = (issue: Issue, rule: Rule): CardCopy =>
  rule.card?.(issue) ?? fallbackOf(issue, rule);

const signOf = (sign: "+" | "-" | ""): HTMLElement =>
  h(
    "span",
    { class: "c-sign", "data-sign": sign === "" ? undefined : sign },
    sign === "-" ? MINUS : sign
  );

const swatchOf = (color: string): HTMLElement => {
  const node = h("i", { class: "c-swatch" });

  node.style.background = color;

  return h("span", { class: "c-swatch-slot" }, node);
};

const rowOf = (row: SheetRow): HTMLElement => {
  if (row.kind === "note") {
    return h("div", { class: "c-note" }, `// ${row.text}`);
  }

  return h(
    "div",
    { class: "c-row" },
    signOf(row.sign),
    row.swatch === undefined ? null : swatchOf(row.swatch),
    h("bdi", { class: "c-code" }, row.text),
    row.ratio === undefined
      ? null
      : h("span", { class: "c-ratio", "data-sign": row.sign }, row.ratio)
  );
};

const bodyOf = (copy: CardCopy, lineId: string): HTMLElement =>
  h(
    "div",
    { class: "c-desc" },
    h("p", { class: "c-line", id: lineId }, copy.line),
    copy.sheet.length === 0
      ? null
      : h("div", { class: "c-sheet" }, ...copy.sheet.map(rowOf))
  );

export { bodyOf, copyOf };
