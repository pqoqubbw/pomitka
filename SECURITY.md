# Security policy

## Report a vulnerability

Report it privately at https://github.com/pqoqubbw/pomitka/security/advisories/new. Please don't open a public issue, discussion or pull request about it.

Tell me the version, what an attacker can do, and the smallest page, command or steps that show it.

I maintain pomitka alone. I reply within 7 days. Once a fix is released, I publish a GitHub security advisory and credit you, unless you'd rather stay anonymous.

## Supported versions

| Version                                | Supported |
| -------------------------------------- | --------- |
| Latest release of the npm package      | Yes       |
| Latest version of the Chrome extension | Yes       |
| Older releases                         | No        |

Fixes land in the next release only, so upgrade to get them.

## Scope

This covers the `pomitka` npm package with its CLI and Vite plugin, the Chrome extension, and the GitHub Actions workflows in this repository.

The parts that handle untrusted input are:

- the checked page, which can be hostile: pomitka treats its text as data, runs the CLI's checks in a separate JavaScript context the page can't reach, and never sends findings off the machine by itself;
- sessions for pages behind a sign-in, which stay in memory and go only to hosts you allow;
- the local service behind `pomitka now`, which listens on 127.0.0.1 only, checks the Host and Origin headers and the peer's user, and pairs each tab with a key the user hands over in a link fragment, which never leaves the browser. A tab sends nothing until the service proves that key.
