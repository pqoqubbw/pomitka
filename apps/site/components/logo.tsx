import { glyphOf } from "../lib/icons";
import { WORDMARK } from "./glyphs";

const TILE = 24;
const INSET = 3;

const Logo = () => {
  const mark = glyphOf("mark");
  const scale = (TILE - INSET * 2) / 264;

  return (
    <span className="logo">
      <span className="logo-tile">
        <svg
          aria-hidden="true"
          height={TILE}
          viewBox={`0 0 ${TILE} ${TILE}`}
          width={TILE}
        >
          <defs>
            <linearGradient id="logo-face" x1="0" x2="0" y1="0" y2="1">
              <stop className="logo-face-top" offset="0" />
              <stop className="logo-face-bottom" offset="1" />
            </linearGradient>
          </defs>
          <path
            d={mark.paths[0]?.d ?? ""}
            fill="url(#logo-face)"
            transform={`translate(${INSET} ${INSET}) scale(${scale})`}
          />
        </svg>
      </span>
      <svg
        aria-hidden="true"
        className="logo-word"
        height="20"
        viewBox={WORDMARK.box}
        width={(1144.16 / 264) * 20}
      >
        <path d={WORDMARK.d} fill="currentColor" />
      </svg>
    </span>
  );
};

export { Logo };
