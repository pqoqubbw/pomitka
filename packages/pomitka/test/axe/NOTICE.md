# axe-core rule integration fixtures

`rules/` holds the rule integration fixtures of [axe-core](https://github.com/dequelabs/axe-core) (`test/integration/rules`, every `*.html` and `*.json`), commit e80f6b797b32b5f9d60ddaa0a7afad6ed864f121. They are Copyright (c) 2015 - 2026 Deque Systems, Inc. and covered by the Mozilla Public License 2.0; `LICENSE` holds the Exhibit A notice and the full license text.

Changes: none to the copied files. `runner.js` and `README.md` from the same folder are left out. `cases.json` is generated from the `*.json` files and lists each fixture with its expected `passes`, `violations` and `incomplete` selectors. `node scripts/axe.ts <clone>` refreshes the copy.

The code that runs these fixtures against pomitka (`../axe.browser.test.ts`, `../axe-map.json`, `../oracle.ts`, `../oracle-probe.ts`) is not part of this folder and not covered by its license.
