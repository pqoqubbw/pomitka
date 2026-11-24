import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

type Props = {
  children: ReactNode;
};

const metadata: Metadata = {
  title: { default: "pomitka", template: "%s | pomitka" },
};

const RootLayout = ({ children }: Props) => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export { metadata };
export default RootLayout;
