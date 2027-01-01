import { probeControl } from "./dom";
import { hasPrefix } from "./native";

type Initial = { names: readonly string[]; values: readonly string[] };

const KNOWN = new WeakMap<Document, Map<RegExp, Initial>>();

const initialOf = (skipped: RegExp): Initial => {
  const known = KNOWN.get(document) ?? new Map<RegExp, Initial>();
  let initial = known.get(skipped);

  KNOWN.set(document, known);

  if (initial === undefined) {
    initial = probeControl(
      document,
      "div",
      (probe) => {
        probe.style.setProperty("all", "initial");
      },
      (probe) => {
        const style = getComputedStyle(probe);
        const names: string[] = [];

        for (let at = 0; at < style.length; at += 1) {
          const name = style.item(at);

          if (!hasPrefix(name, "--") && !skipped.test(name)) {
            names.push(name);
          }
        }

        return {
          names,
          values: names.map((name) => style.getPropertyValue(name)),
        };
      }
    );

    known.set(skipped, initial);
  }

  return initial;
};

const isInitial = (
  style: CSSStyleDeclaration,
  skipped: RegExp,
  spare: ReadonlySet<string>
): boolean => {
  const { names, values } = initialOf(skipped);

  return names.every(
    (name, at) => style.getPropertyValue(name) === values[at] || spare.has(name)
  );
};

export { initialOf, isInitial };
