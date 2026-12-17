import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "../../../packages/pomitka/design/tokens.css";
import "./docs-tokens.css";
import "./globals.css";
import { themeCss } from "../lib/theme";

type Props = {
  children: ReactNode;
};

const SANS = localFont({
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
  src: "./fonts/inter-latin.woff2",
  variable: "--font-site-sans",
  weight: "400 600",
});

const MONO = localFont({
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
  src: "./fonts/paper-mono-latin.woff2",
  variable: "--font-site-mono",
  weight: "400 600",
});

const PLATFORM =
  'document.documentElement.dataset.platform=/Mac|iPhone|iPad/.test(navigator.platform)?"mac":"other"';

const metadata: Metadata = {
  metadataBase: new URL("https://pomitka.com"),
  title: { default: "Pomitka", template: "%s | Pomitka docs" },
};

const viewport: Viewport = {
  colorScheme: "light dark",
};

const RootLayout = ({ children }: Props) => (
  <html
    suppressHydrationWarning
    className={`${SANS.variable} ${MONO.variable}`}
    lang="en"
  >
    <head>
      <link
        href="/llms.txt"
        rel="alternate"
        title="Docs index for agents"
        type="text/plain"
      />
      <style>{themeCss()}</style>
      <script>{PLATFORM}</script>
    </head>
    <body>
      <div className="isolate">{children}</div>
    </body>
  </html>
);

export { metadata, viewport };
export default RootLayout;
