import { Rule, Stage } from "../../kit";

// Condensed from docs/brand/research/logo-round-1/constraints.md and landscape.md.
const RULES: [string, string][] = [
  [
    "reads from its top half at 16 px",
    "chrome's count badge covers the bottom of the toolbar icon",
  ],
  [
    "never red, orange, green or grey as its colour",
    "the product already uses them for certain, review, fixed and ghost",
  ],
  [
    "an accent, if any, in blue to violet",
    "OKLCH hue 250 to 290, the only band clear of the product's states",
  ],
  [
    "one colour still works",
    "windows forced colours turns every mark to one system colour",
  ],
  [
    "not a person, a shield or a seal",
    "those belong to accessibility overlays and compliance badges",
  ],
  [
    "not a white glyph on a black tile",
    "eleven of 24 dev tools do this, and at 16 px they are the same",
  ],
  [
    "lowercase, like the product writes it",
    "npx pomitka, data-pomitka-ignore, pomitka found 12 problems",
  ],
  [
    "never shows pass or fail by itself",
    "the chips carry state; the mark stays the same",
  ],
];

const Rules = () => (
  <Stage>
    <Rule title="what any new mark has to pass">
      eight checks from the first research round. every logo exploration is held
      to these before it reaches this canvas.
    </Rule>
    <ol className="today-rules">
      {RULES.map(([rule, why], i) => (
        <li key={rule}>
          <span className="today-rule-num">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="today-rule">{rule}</span>
          <span className="today-why">{why}</span>
        </li>
      ))}
    </ol>
  </Stage>
);

export default Rules;
