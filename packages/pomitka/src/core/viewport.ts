import { DOC } from "./doc";
import { attrOf } from "./el";

const PAIR = /(?<key>[^\s=,;]+)[^=,]*=[\s=]*(?<raw>[^\s=,;]*)/gu;

const JOINED = /(?<key>[^\s=,]+)[^=,]*=[\s=]*(?<raw>[^\s=,]*)/gu;

const pairsIn = (content: string, pair: RegExp): Map<string, string> => {
  const props = new Map<string, string>();

  for (const { groups } of content.toLowerCase().matchAll(pair)) {
    props.set(groups?.key ?? "", groups?.raw ?? "");
  }

  return props;
};

const propsOf = (content: string): Map<string, string> =>
  pairsIn(content, PAIR);

const joinedPropsOf = (content: string): Map<string, string> =>
  pairsIn(content, JOINED);

const lastViewportContent = (doc: Document): string | null => {
  const metas = DOC.querySelectorAll(doc, 'meta[name="viewport" i]');
  const last = metas.item(metas.length - 1);

  return last === null ? null : (attrOf(last, "content") ?? "");
};

export { joinedPropsOf, lastViewportContent, propsOf };
