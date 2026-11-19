// A page built in rows, read as one long page at /canvas/<page>/page: a hero, then each row as a
// chapter with its frames in canvas order. Frames are drawn at 1440 px and scaled down to fit,
// never up, and each mounts only while near the screen. Phones get a prompt first: below 768 px the
// frames shrink past reading.
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  contrastRatio,
  over,
  parseColor,
  premultiply,
  unpremultiply,
  WHITE,
} from "../../../../packages/pomitka/src/core/color";
import type { Rgba } from "../../../../packages/pomitka/src/core/color";
import { PageNav } from "./chrome";
import { Chip, InPage, PRODUCT, VH, W } from "./kit";
import type { Chapter, Frame, Page } from "./registry";
import { ThemeSwitch } from "./theme";

type Group = { chapter: Chapter; frames: Frame[] };
type Box = { top: number; left: number; width: number; height: number };
type Mark = Box & { ratio: string };

const PHONE = "(max-width: 767px)";
const RING_OFFSET = 2;

const two = (n: number): string => String(n).padStart(2, "0");

// Rows in canvas order, each with its frames.
const chaptersOf = (frames: Frame[]): Group[] => {
  const groups: Group[] = [];

  for (const frame of frames) {
    const last = groups.at(-1);

    if (last?.chapter.slug === frame.chapter.slug) {
      last.frames.push(frame);
    } else {
      groups.push({ chapter: frame.chapter, frames: [frame] });
    }
  }

  return groups;
};

const subscribe = (change: () => void): (() => void) => {
  const media = matchMedia(PHONE);

  media.addEventListener("change", change);

  return () => {
    media.removeEventListener("change", change);
  };
};

const isPhone = (): boolean => matchMedia(PHONE).matches;

// The colour behind an element: the first ancestor that paints a solid background, else white.
const groundOf = (el: Element): Rgba => {
  for (let at: Element | null = el; at; at = at.parentElement) {
    const parsed = parseColor(getComputedStyle(at).backgroundColor);

    if (parsed && parsed.rgba.a > 0.99) {
      return parsed.rgba;
    }
  }

  return WHITE;
};

// The text's contrast against its ground, measured with pomitka's own colour code.
const ratioOf = (el: Element): string => {
  const text = parseColor(getComputedStyle(el).color);

  if (!text) {
    return "?";
  }

  const ground = groundOf(el);
  const seen = unpremultiply(over(premultiply(text.rgba), premultiply(ground)));

  return `${contrastRatio(seen, ground).toFixed(2)}:1`;
};

// Holds a ring on whichever measured line the pointer or focus is on.
const watchZone = (
  zone: HTMLElement,
  setMark: (mark: Mark | null) => void
): (() => void) => {
  const point = (event: Event): void => {
    const target =
      event.target instanceof Element
        ? event.target.closest("[data-measure]")
        : null;

    if (!target) {
      setMark(null);

      return;
    }

    const rect = target.getBoundingClientRect();
    const base = zone.getBoundingClientRect();

    setMark({
      height: rect.height,
      left: rect.left - base.left,
      ratio: ratioOf(target),
      top: rect.top - base.top,
      width: rect.width,
    });
  };

  const leave = (): void => {
    setMark(null);
  };

  zone.addEventListener("pointerover", point);
  zone.addEventListener("focusin", point);
  zone.addEventListener("pointerleave", leave);

  return () => {
    zone.removeEventListener("pointerover", point);
    zone.removeEventListener("focusin", point);
    zone.removeEventListener("pointerleave", leave);
  };
};

type ContrastRingProps = { zone: HTMLElement | null };

// The hero's mark is the product's own gesture: point at any text in the hero and pomitka's ring
// holds it, 2 px off, with a chip giving its real contrast ratio.
const ContrastRing = ({ zone }: ContrastRingProps) => {
  const [mark, setMark] = useState<Mark | null>(null);

  useEffect(() => (zone ? watchZone(zone, setMark) : undefined), [zone]);

  if (!mark) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="lp-ring"
      style={{
        borderColor: PRODUCT.accent.stroke,
        height: mark.height + RING_OFFSET * 2,
        left: mark.left - RING_OFFSET,
        top: mark.top - RING_OFFSET,
        width: mark.width + RING_OFFSET * 2,
      }}
    >
      <span className="lp-ring-chip">
        <Chip tier="accent">{mark.ratio}</Chip>
      </span>
    </div>
  );
};

type HeroProps = { page: Page; chapters: Chapter[] };

const Hero = ({ page, chapters }: HeroProps) => {
  const [zone, setZone] = useState<HTMLElement | null>(null);

  return (
    <section
      ref={setZone}
      id="top"
      aria-labelledby="lp-title"
      className="lp-hero lp-width"
    >
      <p className="lp-kicker" data-measure>
        pomitka brand
      </p>
      <h1 id="lp-title" className="lp-title" data-measure>
        {page.title.toLowerCase()}, one idea to a screen.
      </h1>
      <p className="lp-lede" data-measure>
        point at any line here. pomitka holds it with its own ring and measures
        its contrast, the way it marks your page.
      </p>
      <nav aria-label="contents" className="lp-contents">
        <ol>
          {chapters.map((chapter, i) => (
            <li key={chapter.slug}>
              <a href={`#${chapter.slug}`} data-measure>
                <span className="lp-num">{two(i + 1)}</span>
                {chapter.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <ContrastRing zone={zone} />
    </section>
  );
};

type SlotSetters = {
  setShown: (shown: boolean) => void;
  setK: (k: number) => void;
  setH: (h: number) => void;
};

// Mounts the frame on screen, unmounts it a screen away, and keeps its scale and height.
const watchSlot = (
  el: HTMLElement,
  body: HTMLElement,
  frame: Frame,
  { setShown, setK, setH }: SlotSetters
): (() => void) => {
  const into = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting === true) {
      setShown(true);
    }
  });

  const near = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting === true) {
        // A failed early load is retried when the frame mounts.
        frame.load().catch(() => null);
      } else {
        setShown(false);
      }
    },
    { rootMargin: "100% 0px" }
  );

  const sized = new ResizeObserver(() => {
    setK(Math.min(1, el.clientWidth / W));

    if (body.offsetHeight > 0) {
      setH(body.offsetHeight);
    }
  });

  into.observe(el);
  near.observe(el);
  sized.observe(el);
  sized.observe(body);

  return () => {
    into.disconnect();
    near.disconnect();
    sized.disconnect();
  };
};

type SlotProps = { frame: Frame };

// One frame as on the canvas: drawn 1440 wide and scaled to fit, never above 1. It mounts as it
// comes on screen, unmounts a screen away keeping its last height, and its code loads a screen
// ahead.
const Slot = ({ frame }: SlotProps) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [k, setK] = useState(1);
  const [h, setH] = useState(VH);

  useEffect(
    () =>
      outer.current && inner.current
        ? watchSlot(outer.current, inner.current, frame, {
            setH,
            setK,
            setShown,
          })
        : undefined,
    [frame]
  );

  return (
    <div
      ref={outer}
      id={frame.name}
      className="lp-slot"
      style={{ height: h * k }}
    >
      <div
        ref={inner}
        className="lp-slot-inner"
        style={{ scale: k < 1 ? String(k) : undefined, width: W }}
      >
        {shown ? (
          <Suspense>
            <frame.View />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
};

type BodyProps = { page: Page };

const Body = ({ page }: BodyProps) => {
  const chapters = useMemo(() => chaptersOf(page.frames), [page.frames]);

  return (
    <InPage.Provider value>
      <div className="lp">
        <header className="lp-header">
          <div className="lp-width lp-header-inner">
            <PageNav current={page} view="page" />
            <ThemeSwitch />
          </div>
        </header>
        <main>
          <Hero page={page} chapters={chapters.map((group) => group.chapter)} />
          {chapters.map(({ chapter, frames }, i) => (
            <section
              key={chapter.slug}
              id={chapter.slug}
              data-chapter
              aria-labelledby={`${chapter.slug}-title`}
              className="lp-chapter"
            >
              <div className="lp-width lp-chapter-head">
                <h2 id={`${chapter.slug}-title`} className="lp-chapter-title">
                  <span className="lp-num">{two(i + 1)}</span>
                  {chapter.title}
                </h2>
                <p className="lp-lede">{chapter.line}</p>
              </div>
              <div className="lp-width lp-frames">
                {frames.map((frame) => (
                  <Slot key={frame.name} frame={frame} />
                ))}
              </div>
            </section>
          ))}
        </main>
      </div>
    </InPage.Provider>
  );
};

type PromptProps = { title: string; onStay: () => void };

// Phones get this first: the frames are drawn for a desktop and shrink past reading.
const Prompt = ({ title, onStay }: PromptProps) => {
  const [said, setSaid] = useState<"copied" | "failed">();

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(location.href);
      setSaid("copied");
    } catch {
      setSaid("failed");
    }
  };

  return (
    <main className="lp-prompt">
      <h1 className="lp-title">{`open the ${title.toLowerCase()} on a bigger screen`}</h1>
      <p className="lp-lede">
        every frame is drawn for a 1440 px screen. below 768 px it shrinks past
        reading.
      </p>
      <button
        type="button"
        className="cv-text-btn lp-copy"
        onClick={() => {
          copy().catch(() => null);
        }}
      >
        copy the link
      </button>
      <p aria-live="polite" className="lp-said">
        {said === "copied" ? "link copied." : null}
        {said === "failed" ? "couldn't copy. use the address bar." : null}
      </p>
      <button type="button" className="lp-stay" onClick={onStay}>
        continue on this phone
      </button>
    </main>
  );
};

type LongPageProps = { page: Page };

const LongPage = ({ page }: LongPageProps) => {
  const phone = useSyncExternalStore(subscribe, isPhone);
  const [stay, setStay] = useState(false);

  if (phone && !stay) {
    return (
      <Prompt
        title={page.title}
        onStay={() => {
          setStay(true);
        }}
      />
    );
  }

  return <Body page={page} />;
};

export default LongPage;
