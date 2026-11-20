import { accessibleName } from "../src/core/accname";
import { roleOf } from "../src/core/aria";

type Check =
  | { kind: "label" | "role"; selector: string }
  | { kind: "roles"; selector: string; roles: string[] }
  | { kind: "assign"; roles: string[] }
  | { kind: "name"; selector: string; expected: string[] };

type Measured = {
  kind: "label" | "role";
  testname: string;
  expected: string[];
  name: string;
  role: string;
  unsure: boolean;
  html: string;
};

type Probe = { checks?: Check[]; result?: Measured[]; error?: string };

const SCOPE: typeof globalThis & { __wpt?: Probe } = globalThis;
const probe = SCOPE.__wpt ?? {};
const HTML_LIMIT = 400;

const testnameOf = (el: Element): string | undefined =>
  el instanceof HTMLElement || el instanceof SVGElement
    ? el.dataset.testname
    : undefined;

const measure = (
  el: Element,
  kind: Measured["kind"],
  expected: string[],
  testname: string
): Measured => {
  const { name, unsure } = accessibleName(el);

  return {
    expected,
    html: el.outerHTML.slice(0, HTML_LIMIT),
    kind,
    name,
    role: roleOf(el),
    testname,
    unsure,
  };
};

const fromAttribute = (
  check: Check & { selector: string },
  kind: Measured["kind"],
  attribute: string
): Measured[] =>
  [...document.querySelectorAll(check.selector)]
    .filter((el) => el.hasAttribute(attribute))
    .map((el) => {
      const expected = el.getAttribute(attribute) ?? "";

      return measure(el, kind, [expected], testnameOf(el) ?? expected);
    });

const run = (check: Check): Measured[] => {
  switch (check.kind) {
    case "label": {
      return fromAttribute(check, "label", "data-expectedlabel");
    }

    case "role": {
      return fromAttribute(check, "role", "data-expectedrole");
    }

    case "roles": {
      return [...document.querySelectorAll(check.selector)].map((el) =>
        measure(el, "role", check.roles, testnameOf(el) ?? el.localName)
      );
    }

    case "assign": {
      return check.roles.map((role) => {
        const el = document.createElement("div");

        el.append(document.createTextNode("x"));
        el.setAttribute("role", role);
        document.body.append(el);

        const measured = measure(
          el,
          "role",
          [role.toLowerCase()],
          `role: ${role}`
        );

        el.remove();

        return measured;
      });
    }

    case "name": {
      const el = document.querySelector(check.selector);

      return el ? [measure(el, "label", check.expected, check.selector)] : [];
    }

    default: {
      return [];
    }
  }
};

try {
  probe.result = (probe.checks ?? []).flatMap(run);
} catch (error) {
  probe.error = String(error);
}
