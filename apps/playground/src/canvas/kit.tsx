// What every brand frame shares. A frame is one screen, 1440 by 900, holding one idea, with its own
// heading and line, since it is read alone, on the canvas and stacked in the long page. Frames use
// fixed px, never vh: on the canvas each one sits in a frame as tall as itself.
import { createContext, useContext, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

// The overlay's own colours and chip, as packages/pomitka/src/ui/overlay.ts draws them.
// shortcut: copied from overlay.ts (PALETTE, ACCENT, FONT, LABEL_H); export them from the package
// once frames need to track changes there.
const PRODUCT = {
  accent: { label: "#151515", stroke: "#151515", text: "#ffffff" },
  certain: {
    fill: "rgba(229, 72, 77, 0.04)",
    label: "#c62a2f",
    stroke: "#e5484d",
    text: "#ffffff",
  },
  chip: {
    font: '500 11px "Paper Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    height: 18,
    pad: 6,
    radius: 4,
  },
  review: {
    fill: "rgba(0, 0, 0, 0.02)",
    label: "#f76b15",
    stroke: "#9a9a9a",
    text: "#1f0d00",
  },
} as const;

const W = 1440;
const VH = 900;

// True inside the long page, where frames are chapters' sections and their headings step down.
const InPage = createContext(false);

const finish = (root: HTMLElement): void => {
  for (const animation of root.getAnimations({ subtree: true })) {
    animation.finish();
  }
};

const INPUTS = ["pointerdown", "keydown"] as const;

// Reduced motion lands on the end at once; otherwise the first click or key does.
const finishOnFirstInput = (el: HTMLElement): (() => void) => {
  const done = (): void => {
    finish(el);
  };

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    done();
  } else {
    for (const kind of INPUTS) {
      addEventListener(kind, done, { once: true, passive: true });
    }
  }

  return () => {
    for (const kind of INPUTS) {
      removeEventListener(kind, done);
    }
  };
};

type StageProps = { children: ReactNode; tall?: boolean };

// The 1440 by 900 frame. A section, never the page's main. Reduced motion lands on the end at
// once, and a first click or key finishes this frame's own animations, no one else's.
const Stage = ({ children, tall = false }: StageProps) => {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(
    () => (root.current ? finishOnFirstInput(root.current) : undefined),
    []
  );

  return (
    <section ref={root} className={tall ? "cv-stage cv-tall" : "cv-stage"}>
      {children}
    </section>
  );
};

type RuleProps = { title: string; children: ReactNode };

// The frame's heading and its one line: h2 alone, h3 on the long page.
const Rule = ({ title, children }: RuleProps) => {
  const Heading = useContext(InPage) ? "h3" : "h2";

  return (
    <header className="cv-rule">
      <Heading className="cv-rule-title">{title}</Heading>
      <p className="cv-rule-line">{children}</p>
    </header>
  );
};

type ChipProps = { tier?: "certain" | "review" | "accent"; children: string };

// The product's chip, drawn in the DOM with the overlay's numbers.
const Chip = ({ tier = "certain", children }: ChipProps) => (
  <span
    className="cv-chip"
    style={{
      background: PRODUCT[tier].label,
      borderRadius: PRODUCT.chip.radius,
      color: PRODUCT[tier].text,
      font: PRODUCT.chip.font,
      height: PRODUCT.chip.height,
      padding: `0 ${PRODUCT.chip.pad}px`,
    }}
  >
    {children}
  </span>
);

export { Chip, InPage, PRODUCT, Rule, Stage, VH, W };
