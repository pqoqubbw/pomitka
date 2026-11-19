import icon16 from "../../../../../extension/static/icons/16.png";
import icon32 from "../../../../../extension/static/icons/32.png";
import icon48 from "../../../../../extension/static/icons/48.png";
import icon128 from "../../../../../extension/static/icons/128.png";
import off32 from "../../../../../extension/static/icons/off-32.png";
import { Rule, Stage } from "../../kit";

const ICONS: [string, number, string][] = [
  [icon128, 128, "128, store"],
  [icon48, 48, "48, extensions page"],
  [icon32, 32, "32, windows"],
  [icon16, 16, "16, toolbar"],
  [off32, 32, "off, toolbar"],
];

// Every place the name shows today, read from the repo (apps/extension, packages/pomitka/src/cli).
const PLACES: [string, string][] = [
  ["chrome toolbar", "a white p on a near-black tile"],
  ["terminal", "pomitka, an accessibility checker for agents"],
  ["npm", "pomitka, version 0.0.0, never published"],
  ["readme", "# pomitka, no logo"],
  ["web", "pomitka.dev, in package.json, no site yet"],
];

const Identity = () => (
  <Stage>
    <Rule title="everything that carries the name today">
      one placeholder icon and the word in lowercase. no mark, no colour of its
      own, nothing in the terminal.
    </Rule>
    <ul className="today-icons">
      {ICONS.map(([src, size, label]) => (
        <li key={label}>
          <img src={src} alt="" width={size} height={size} />
          <span>{label}</span>
        </li>
      ))}
    </ul>
    <dl className="today-places">
      {PLACES.map(([where, what]) => (
        <div key={where}>
          <dt>{where}</dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  </Stage>
);

export default Identity;
