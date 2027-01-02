import type { Metadata } from "next";

const metadata: Metadata = {
  description: "The pomitka Chrome extension collects no user data.",
  title: "Privacy policy",
};

const PrivacyPage = () => (
  <main className="mx-auto max-w-[calc(640px+var(--gutter)*2)] px-(--gutter) pt-18 pb-30">
    <h1 className="mb-2 text-32 font-semibold text-fg">Privacy policy</h1>
    <p className="mb-8 text-14 leading-line-24 text-fg-muted">
      Last updated January 1, 2027
    </p>

    <p className="mb-4">
      This policy covers the pomitka Chrome extension. It collects no user data.
    </p>

    <h2 className="mt-10 mb-3 text-16 font-semibold text-fg">
      What the extension reads
    </h2>
    <p className="mb-4">
      The extension checks a tab only after you click its toolbar icon or press
      its shortcut. It reads that page to find accessibility problems and
      outlines them over the page. The check runs inside your browser, and
      nothing it reads leaves your device.
    </p>

    <h2 className="mt-10 mb-3 text-16 font-semibold text-fg">What it stores</h2>
    <p className="mb-4">In the extension&apos;s own storage in Chrome:</p>
    <ul className="mb-4 list-disc pl-5">
      <li>the level you picked, AA or AAA;</li>
      <li>which tabs are being checked, cleared when the browser closes.</li>
    </ul>
    <p className="mb-4">
      In the local storage of each site you check, under keys that start with{" "}
      <code className="font-mono text-[length:var(--text-13)] tracking-0">
        pomitka:
      </code>
      , four display settings, so the overlay looks the same next time: the
      light or dark theme, whether rings are shown, which check groups are
      hidden, and the corner the badge sits in. Scripts on that site can read
      these keys. Clearing the site&apos;s data in Chrome removes them.
    </p>
    <p className="mb-4">None of this leaves your device.</p>

    <h2 className="mt-10 mb-3 text-16 font-semibold text-fg">What it sends</h2>
    <p className="mb-4">
      No data about you or the page. The extension has no analytics, sets no
      cookies and loads no remote code. No data is sold or shared with anyone.
    </p>
    <p className="mb-4">
      To check colors and icons, it may load an image, an icon file or a video
      of the page once more, from the address the page itself uses. That site
      sees an ordinary request for its own file.
    </p>

    <h2 className="mt-10 mb-3 text-16 font-semibold text-fg">Changes</h2>
    <p className="mb-4">
      If this ever changes, this page will be updated before the extension does.
    </p>
  </main>
);

export { metadata };
export default PrivacyPage;
