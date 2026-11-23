# ACT Rules test cases

`cases/` and `test-assets/` hold test cases from the ACT Rules Community Group, taken from [w3c/wcag-act-rules](https://github.com/w3c/wcag-act-rules) (`content-assets/wcag-act-rules`), commit 9a2d7f903357eb728a0f83f00db75d4f32417ab4. `map.json` lists which ACT rules map to which pomitka rules; `node scripts/act.ts <clone>` refreshes the copy.

`all/` holds every test case of every ACT rule, approved, proposed and deprecated (1255 cases of 94 rules), taken from the rule pages of [act-rules/act-rules.github.io](https://github.com/act-rules/act-rules.github.io) (`_rules/*.md` and `test-assets/`), commit 50d2bede1ee705be6840d06f356a6ae2fd94cb2c. `node scripts/act.ts --all <clone>` refreshes it. Each example is written to `all/cases/<rule id>/<sha1 of the snippet>.<html|svg|xml|xhtml|js>`; an HTML snippet without its own document is wrapped in a page with `lang="en"` and the example title, as the W3C copy does. `all/cases.json` lists every case with its rule name, whether the rule is deprecated, and `network` for the cases that load or redirect to another host.

Changes: only cases for the mapped rules are kept in `cases/`, `/test-assets/` links point to the local copy, and audio and video files are re-encoded at a tiny size with the same length and the same audio tracks.

This software or document includes material copied from or derived from ACT Rules (https://www.w3.org/WAI/standards-guidelines/act/rules/). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/

## W3C Software and Document Notice and License

This work is being provided by the copyright holders under the following license.

By obtaining and/or copying this work, you (the licensee) agree that you have read, understood, and will comply with the following terms and conditions.

Permission to copy, modify, and distribute this work, with or without modification, for any purpose and without fee or royalty is hereby granted, provided that you include the following on ALL copies of the work or portions thereof, including modifications:

- The full text of this NOTICE in a location viewable to users of the redistributed or derivative work.
- Any pre-existing intellectual property disclaimers, notices, or terms and conditions. If none exist, the W3C software and document short notice should be included.
- Notice of any changes or modifications, through a copyright statement on the new code or document such as "This software or document includes material copied from or derived from [title and URI of the W3C document]. Copyright © [$year-of-document] World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/"

THIS WORK IS PROVIDED "AS IS," AND COPYRIGHT HOLDERS MAKE NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO, WARRANTIES OF MERCHANTABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE OF THE SOFTWARE OR DOCUMENT WILL NOT INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR OTHER RIGHTS.

COPYRIGHT HOLDERS WILL NOT BE LIABLE FOR ANY DIRECT, INDIRECT, SPECIAL OR CONSEQUENTIAL DAMAGES ARISING OUT OF ANY USE OF THE SOFTWARE OR DOCUMENT.

The name and trademarks of copyright holders may NOT be used in advertising or publicity pertaining to the work without specific, written prior permission. Title to copyright in this work will at all times remain with copyright holders.
