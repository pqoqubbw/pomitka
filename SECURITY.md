# Security

Report a vulnerability privately through GitHub: open the repository's Security tab and choose "Report a vulnerability". Please don't open a public issue for it.

Include what you found, how to reproduce it and which version you used.

pomitka runs in development, in the CLI and in the browser extension. The parts that handle untrusted input are:

- the checked page, which can be hostile: pomitka treats its text as data, runs the CLI script in an isolated world, and never sends findings off the machine;
- sessions for pages behind a sign-in, which stay in memory and go only to hosts you allow;
- the local service behind `pomitka now`, which listens on 127.0.0.1 only, checks Host, Origin and the peer's user, and pairs each tab with a key.
