# Web Platform Tests accessibility cases

`pages/` holds test pages from [web-platform-tests/wpt](https://github.com/web-platform-tests/wpt) at commit f697d451dfde12330db11b050e75b0eafe6e17ce, under the 3-Clause BSD License in `LICENSE.md`. They come from `accname/`, `core-aam/`, `dpub-aam/`, `html-aam/`, `svg-aam/` and `wai-aria/`. The copy has every page that checks names or roles through `wai-aria/scripts/aria-utils.js`, plus the `accname/manual/name_test_case_*` pages. `node scripts/wpt.ts <clone>` refreshes the pages and `cases.json`.

Changes made by `scripts/wpt.ts`:

- It swaps the `testharness.js`, `testdriver.js` and `aria-utils.js` script tags for one inline stub. The stub defines `AriaUtils`, `promise_test`, `test` and `setup` as no-ops, so each page's own setup script still runs.
- It drops the `ATTAcomm` script and the `manual.css` link from the manual pages and writes the expected name from their AXAPI and UIA steps into `cases.json`.
- It writes `cases.json` with the selectors and role lists each page passed to `AriaUtils`. Expected labels and roles stay in the pages as `data-expectedlabel` and `data-expectedrole`.
- It copies `accname/manual/foo.jpg` unchanged. No other WPT files are included.
