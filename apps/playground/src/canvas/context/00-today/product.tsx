import type { ReactNode } from "react";

import { Chip, PRODUCT, Rule, Stage } from "../../kit";

// The numbers come from the code (packages/pomitka/src/rules, read 19 Nov 2026), not the old site.
const FACTS: [string, string][] = [
  ["53", "rules"],
  ["31 of 55", "WCAG 2.2 A and AA criteria checked"],
  ["dev only", "production builds get a no-op"],
];

type MarkedProps = {
  children: ReactNode;
  chip?: string;
  tier: "certain" | "review";
};

// An element as the overlay marks it: a 1px ring just outside the box, the chip above its corner.
const Marked = ({ children, chip, tier }: MarkedProps) => (
  <span className="today-marked">
    <span
      aria-hidden="true"
      className="today-ring"
      style={{
        background: PRODUCT[tier].fill,
        borderColor: PRODUCT[tier].stroke,
        borderStyle: tier === "certain" ? "solid" : "dashed",
      }}
    />
    {chip === undefined ? null : (
      <span aria-hidden="true" className="today-chip">
        <Chip>{chip}</Chip>
      </span>
    )}
    {children}
  </span>
);

const Product = () => (
  <Stage>
    <Rule title="pomitka marks what fails, on the page you are building">
      a ring around the element and a chip with what it measured. red is a
      certain failure. the dashed grey ring asks a person to look.
    </Rule>
    <div className="today-page" aria-label="a page with pomitka's marks on it">
      <p className="today-eyebrow">orbit, the demo app in this playground</p>
      <p className="today-headline">ship docs your team actually reads</p>
      <Marked chip="2.08:1" tier="certain">
        <span className="today-faint">
          write once, publish everywhere, keep it current.
        </span>
      </Marked>
      <div className="today-actions">
        <Marked chip="no name" tier="certain">
          <span className="today-icon-btn" />
        </Marked>
        <span className="today-button">start free</span>
        <Marked tier="review">
          <span className="today-shadow">text over a shadow</span>
        </Marked>
      </div>
    </div>
    <dl className="today-facts">
      {FACTS.map(([value, label]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </Stage>
);

export default Product;
