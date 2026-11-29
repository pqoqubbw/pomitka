import { DOC } from "./doc";
import { attrOf } from "./el";

const SEPARATOR = /[,;]/u;

const propsOf = (content: string): Map<string, string> => {
  const props = new Map<string, string>();

  for (const part of content.split(SEPARATOR)) {
    const [key = "", raw = ""] = part.split("=");

    props.set(key.trim().toLowerCase(), raw.trim().toLowerCase());
  }

  return props;
};

const lastViewportContent = (doc: Document): string | null => {
  const metas = DOC.querySelectorAll(doc, 'meta[name="viewport" i]');
  const last = metas.item(metas.length - 1);

  return last === null ? null : (attrOf(last, "content") ?? "");
};

export { lastViewportContent, propsOf };
