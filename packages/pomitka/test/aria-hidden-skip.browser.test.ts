import { afterEach, describe, expect, it } from "vitest";

import { ariaAttr } from "../src/rules/aria-attr";
import { ariaKeyshortcuts } from "../src/rules/aria-keyshortcuts";
import { ariaProhibited } from "../src/rules/aria-prohibited";
import { ariaRange } from "../src/rules/aria-range";
import { deprecatedAria } from "../src/rules/deprecated-aria";
import { dl } from "../src/rules/dl";
import { errorSuggestion } from "../src/rules/error-suggestion";
import { headerData } from "../src/rules/header-data";
import { inputType } from "../src/rules/input-type";
import { invalidMessage } from "../src/rules/invalid-message";
import { justifiedText } from "../src/rules/justified-text";
import { linkInText } from "../src/rules/link-in-text";
import { selectColors } from "../src/rules/select-colors";
import { spellcheckCodes } from "../src/rules/spellcheck-codes";
import { userSelect } from "../src/rules/user-select";
import type { Rule } from "../src/types";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const PROSE =
  "Justified text stretches the spaces between words so both edges line up, which leaves uneven gaps. ".repeat(
    3
  );

const STYLE = `
  <style>
    .prose p { color: #333; font: 16px/1.5 Arial, sans-serif; }
    .prose a { color: #555; text-decoration: none; }
    .fixed { color: #222 }
    .schemed { color-scheme: light dark }
  </style>
`;

const CASES: readonly (readonly [Rule, string])[] = [
  [ariaAttr, '<div aria-labell="x">x</div>'],
  [ariaKeyshortcuts, '<button aria-keyshortcuts="S+Shift">Save</button>'],
  [ariaProhibited, '<div aria-label="label">x</div>'],
  [
    ariaRange,
    '<div role="slider" tabindex="-1" aria-label="v" aria-valuemin="10" aria-valuemax="0" aria-valuenow="5"></div>',
  ],
  [deprecatedAria, '<div aria-grabbed="true">Foo</div>'],
  [dl, "<dl><dt>a</dt><dd>b</dd><p>c</p></dl>"],
  [
    headerData,
    "<table><tr><th>Name</th><th>Projects</th></tr><tr><td>Ann</td></tr></table>",
  ],
  [invalidMessage, '<input tabindex="-1" aria-invalid="true">'],
  [
    errorSuggestion,
    '<input tabindex="-1" type="email" aria-invalid="true" aria-errormessage="e1"><p id="e1">Invalid</p>',
  ],
  [inputType, '<input tabindex="-1" autocomplete="email">'],
  [spellcheckCodes, '<input tabindex="-1" autocomplete="one-time-code">'],
  [
    selectColors,
    '<div class="schemed"><select tabindex="-1" class="fixed" aria-label="a"><option>One</option></select></div>',
  ],
  [justifiedText, `<p style="text-align:justify;width:220px">${PROSE}</p>`],
  [linkInText, '<p>Read <a href="#1" tabindex="-1">the docs</a> today.</p>'],
  [
    userSelect,
    '<p style="user-select: none; -webkit-user-select: none">This paragraph holds an order number people copy</p>',
  ],
];

const countOf = (engine: Engine, root: Element): number =>
  [...engine.issues.values()].filter((issue) => root.contains(issue.el)).length;

const state: { engine: Engine | null } = { engine: null };

describe("aria-hidden content", () => {
  afterEach(() => {
    state.engine?.stop();
    state.engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES.map(([rule, html]) => [rule.meta.id, rule, html] as const))(
    "%s skips what aria-hidden hides",
    async (_id, rule, html) => {
      document.body.innerHTML = `${STYLE}<section class="prose" id="shown">${html}</section><section class="prose" id="hidden" aria-hidden="true">${html}</section>`;

      const engine = await audit("aaa", [rule]);

      state.engine = engine;

      const shown = document.querySelector("#shown");
      const hidden = document.querySelector("#hidden");

      expect(shown && countOf(engine, shown)).toBeGreaterThan(0);
      expect(hidden && countOf(engine, hidden)).toBe(0);
    }
  );
});
