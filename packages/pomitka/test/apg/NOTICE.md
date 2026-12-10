# ARIA Authoring Practices examples

This folder holds the 76 example pages of the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) from [w3c/aria-practices](https://github.com/w3c/aria-practices), commit f14b2490a6728cda85fd7feafbd148b3c3eaf038: `patterns/*/examples` with their scripts, stylesheets and images, the shared scripts, stylesheets and templates in `shared/`, and the pattern icons in `images/` that the pages load. `w3c/base.css` is the W3C specification stylesheet (https://www.w3.org/StyleSheets/TR/2016/base.css) that every example page links to.

Changes: the pages load `w3c/base.css` from this folder, and its remote images are removed. Other stylesheets, scripts and frames loaded from other hosts (Font Awesome, the assistive technology support tables) point to a missing local file under `offline/`, so the pages load nothing from the network. `cases.json` lists every example page. `node scripts/apg.ts <clone>` refreshes the copy.

This software or document includes material copied from or derived from ARIA Authoring Practices Guide (https://www.w3.org/WAI/ARIA/apg/). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/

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
