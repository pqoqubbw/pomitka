import { glyphOf } from "../lib/icons";
import { WORDMARK } from "./glyphs";

const HEIGHT = 20;
const BOX = "0 0 1552.16 264";
const WIDTH = (1552.16 / 264) * HEIGHT;

const Logo = () => {
  const mark = glyphOf("mark");

  return (
    <svg
      aria-hidden="true"
      className="flex-none"
      height={HEIGHT}
      viewBox={BOX}
      width={WIDTH}
    >
      <path d={mark.paths[0]?.d ?? ""} fill="currentColor" />
      <path d={WORDMARK.d} fill="currentColor" />
    </svg>
  );
};

export { Logo };
