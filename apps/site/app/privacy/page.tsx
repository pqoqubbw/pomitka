import type { Metadata } from "next";

const metadata: Metadata = {
  description: "The pomitka Chrome extension collects no user data.",
  title: "Privacy policy",
};

const PrivacyPage = () => (
  <main>
    <h1>Privacy policy</h1>
    <p className="updated">Last updated December 17, 2026</p>

    <p>
      This policy covers the pomitka Chrome extension. It collects no user data.
    </p>

    <h2>What the extension reads</h2>
    <p>
      The extension checks a tab only after you click its toolbar icon or press
      its shortcut. It reads that page to find accessibility problems and
      outlines them over the page. The check runs inside your browser, and
      nothing it reads leaves your device.
    </p>

    <h2>What it stores</h2>
    <p>In the extension&apos;s own storage in Chrome:</p>
    <ul>
      <li>the level you picked, AA or AAA;</li>
      <li>which tabs are being checked, cleared when the browser closes.</li>
    </ul>
    <p>
      In the local storage of each site you check, under keys that start with{" "}
      <code>pomitka:</code>, four display settings, so the overlay looks the
      same next time: the light or dark theme, whether rings are shown, which
      check groups are hidden, and the corner the badge sits in. Scripts on that
      site can read these keys. Clearing the site&apos;s data in Chrome removes
      them.
    </p>
    <p>None of this leaves your device.</p>

    <h2>What it sends</h2>
    <p>
      Nothing. The extension makes no network requests, has no analytics, sets
      no cookies and loads no remote code. No data is sold or shared with
      anyone.
    </p>

    <h2>Changes</h2>
    <p>
      If this ever changes, this page will be updated before the extension does.
    </p>
  </main>
);

export { metadata };
export default PrivacyPage;
