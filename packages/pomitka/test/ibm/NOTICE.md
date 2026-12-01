# IBM Equal Access rule test pages

`rules/` holds rule test pages from [IBM Equal Access](https://github.com/IBMa/equal-access) (`accessibility-checker-engine/test/v2/checker/accessibility/rules`), commit 9c48551b80eba9fe35d917057ad5684a91c2b990. They are Copyright IBM Corp. and covered by the Apache License 2.0; `LICENSE` holds the full text. Pages that carry a copyright header upstream keep it.

What was copied: every `*.html` and `*.htm` page that declares a `UnitTest = { ruleIds, results }` block with at least one result, 631 pages. Pages without that block, the `*.disabled`, `*.txt` and other non-page files are left out. None of the copied pages references a local asset that exists in the source folder, so only pages are copied.

Changed files, each marked with a comment on its first line: in 4 pages the remote URL in `<meta http-equiv="refresh">` is replaced with `#refresh`, so the redirect stays inside the page and the delay the test is about is unchanged:

- `meta_refresh_delay_ruleunit/act-fail-2.html`
- `meta_refresh_delay_ruleunit/act-fail-3.html`
- `meta_refresh_delay_ruleunit/act-pass-1.html`
- `meta_refresh_delay_ruleunit/act-pass-2.html`

Dropped pages (29), because they would load remote resources or a page of the test server:

- Remote scripts, styles, fonts, images or frames: `aria_role_valid_ruleunit/aria_img.html`, `aria_role_valid_ruleunit/picture_hidden.html`, `draggable_alternative_exists_ruleunit/element_draggable.html`, `draggable_alternative_exists_ruleunit/element_dropstop.html`, `element_scrollable_tabbable_ruleunit/act_inapplicable6.html`, `input_label_visible_ruleunit/elements_visible_label.html`, `label_name_visible_ruleunit/accessible_material_icon_class_exist.html`, `label_name_visible_ruleunit/accessible_material_icon_class_not_exist.html`, `label_name_visible_ruleunit/accessible_material_icon_font_exist.html`, `label_ref_valid_ruleunit/Label-shadow-carbon.html`, `text_contrast_sufficient_ruleunit/carbon-240-pass2.html`, `text_contrast_sufficient_ruleunit/Color-usingColorVariable.html`.
- `object` or `embed` pointing at a root-relative path (`/test-assets/...`): the 17 pages `object_text_exists_ruleunit/act_*.html` that do.

`cases.json` is generated from the pages. Each entry lists the page, its `ruleIds` and each expected result: the IBM rule, `reason` (IBM reason id), `level` (the rule's policy in the `IBM_Accessibility` ruleset for that reason: `violation`, `recommendation` or `information`, read from `accessibility-checker-engine/src/v4/rules`), `value` (`PASS`, `FAIL`, `POTENTIAL` or `MANUAL`) and the `dom` xpath. `node scripts/ibm.ts <clone of IBMa/equal-access>` refreshes the copy.

The code that runs these pages against pomitka (`../ibm.browser.test.ts`, `../ibm-map.json`, `../oracle.ts`, `../oracle-probe.ts`, `../../../../scripts/ibm.ts`) is not part of this folder and not covered by its license.
