import { badgeCss } from "./badge/css";
import { cardCss } from "./card/css";
import { chipsCss } from "./chips/css";
import { kitCss } from "./kit/css";
import { listCss } from "./list/css";
import { settingsCss } from "./settings/css";
import { shellCss } from "./shell/css";
import { tokenCss } from "./tokens";

const cssText = (wide: boolean): string =>
  `${tokenCss(".ui", wide)}${shellCss()}${kitCss()}${badgeCss()}${listCss()}${settingsCss()}${cardCss()}${chipsCss()}`;

export { cssText };
