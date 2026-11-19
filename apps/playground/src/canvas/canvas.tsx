// The canvas at /canvas/<page>: one page's frames, live and whole, under one camera. Scroll to move,
// pinch or ⌘/Ctrl + scroll to zoom, anywhere; a press inside a frame goes to the frame, so each one
// works where it sits. Drag the ground to move too. Each frame is its own document in a same-origin
// iframe (/canvas/<page>/<frame>), loaded the first time it comes on screen.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";

import { PageNav } from "./chrome";
import { Icon } from "./icons";
import { VH, W } from "./kit";
import type { Frame, Page } from "./registry";
import { ThemeSwitch } from "./theme";

type Camera = { x: number; y: number; k: number };
type View = Camera & { w: number; h: number };
type Placed = Frame & { x: number; y: number; h: number };
type Laid = { frames: Placed[]; width: number; height: number };
type Heights = Record<string, number>;
type History = { back: boolean; forward: boolean };
// The frame's own history, from the Navigation API. Without it (Firefox) the arrows stay off:
// history.back() would walk the canvas's history once the frame's runs out.
type FrameNavigation = EventTarget & {
  canGoBack: boolean;
  canGoForward: boolean;
  back: () => unknown;
  forward: () => unknown;
};
type Actions = {
  apply: (glide?: boolean) => void;
  fit: (glide?: boolean) => void;
  pan: (dx: number, dy: number) => void;
  wheel: (event: WheelEvent, px: number, py: number) => void;
  zoomAt: (px: number, py: number, factor: number, glide?: boolean) => void;
  zoomBy: (factor: number) => void;
};

const GAP_X = 200;
const GAP_Y = 320;
const MIN_K = 0.03;
const MAX_K = 1.5;
const WHEEL_STEP = 10;
const SETTLE_MS = 120;
const GLIDE_MS = 340;

const within = (n: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, n));

// Keys typed into a field are the field's, never the canvas's.
const typing = (event: KeyboardEvent): boolean =>
  event.target instanceof Element &&
  event.target.closest("input, textarea, select, [contenteditable]") !== null;

// Rows top to bottom, each left to right, each frame as tall as its page.
const plan = (page: Page, heights: Heights): Laid => {
  const byRow = new Map<number, Frame[]>();

  for (const frame of page.frames) {
    byRow.set(frame.row, [...(byRow.get(frame.row) ?? []), frame]);
  }

  const frames: Placed[] = [];
  let y = 0;
  let width = W;

  for (const row of [...byRow.keys()].toSorted((a, b) => a - b)) {
    let x = 0;
    let tall = VH;

    for (const frame of byRow.get(row) ?? []) {
      const h = heights[frame.name] ?? VH;

      frames.push({ ...frame, h, x, y });
      x += W + GAP_X;
      tall = Math.max(tall, h);
    }

    width = Math.max(width, x - GAP_X);
    y += tall + GAP_Y;
  }

  return { frames, height: Math.max(VH, y - GAP_Y), width };
};

// Whatever is on screen loads; what has loaded stays, hidden while off screen.
const onScreen = (frame: Placed, view: View | undefined): boolean => {
  if (!view) {
    return false;
  }

  const left = frame.x * view.k + view.x;
  const top = frame.y * view.k + view.y;

  return (
    left < view.w &&
    left + W * view.k > 0 &&
    top < view.h &&
    top + frame.h * view.k > 0
  );
};

const useCamera = (laid: Laid) => {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const cam = useRef<Camera>({ k: 0.2, x: 0, y: 0 });
  const [view, setView] = useState<View>();
  // Until the camera is moved, it keeps everything in view as frames find their heights.
  const moved = useRef(false);
  const settle = useRef(0);

  const apply = (glide = false): void => {
    const el = world.current;
    const box = stage.current;

    if (!el || !box) {
      return;
    }

    const { x, y, k } = cam.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    el.style.transition =
      glide && !still ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)" : "";

    el.style.willChange = "transform";
    el.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    el.style.setProperty("--inv", String(1 / k));
    el.style.setProperty("--k", String(k));

    if (label.current) {
      label.current.textContent = `${Math.round(k * 100)}%`;
    }

    clearTimeout(settle.current);

    settle.current = window.setTimeout(
      () => {
        el.style.willChange = "";
        setView({ ...cam.current, h: box.clientHeight, w: box.clientWidth });
      },
      glide ? GLIDE_MS : SETTLE_MS
    );
  };

  const zoomAt = (px: number, py: number, factor: number, glide = false) => {
    const now = cam.current;
    const k = within(now.k * factor, MIN_K, MAX_K);

    cam.current = {
      k,
      x: px - ((px - now.x) * k) / now.k,
      y: py - ((py - now.y) * k) / now.k,
    };

    moved.current = true;
    apply(glide);
  };

  const pan = (dx: number, dy: number): void => {
    cam.current.x += dx;
    cam.current.y += dy;
    moved.current = true;
    apply();
  };

  const zoomBy = (factor: number): void => {
    const box = stage.current;

    if (box) {
      zoomAt(box.clientWidth / 2, box.clientHeight / 2, factor, true);
    }
  };

  const fit = (glide = true): void => {
    const box = stage.current;

    if (!box) {
      return;
    }

    const k = within(
      Math.min(
        (box.clientWidth - 96) / laid.width,
        (box.clientHeight - 200) / laid.height
      ),
      MIN_K,
      1
    );

    cam.current = {
      k,
      x: (box.clientWidth - laid.width * k) / 2,
      y: Math.max(96, (box.clientHeight - laid.height * k) / 2),
    };

    apply(glide);
  };

  // A trackpad pinch arrives as a wheel with ctrlKey set; at most 10% a step.
  const wheel = (event: WheelEvent, px: number, py: number): void => {
    event.preventDefault();

    if (event.ctrlKey || event.metaKey) {
      zoomAt(
        px,
        py,
        Math.exp(-within(event.deltaY, -WHEEL_STEP, WHEEL_STEP) / 100)
      );
    } else {
      pan(-event.deltaX, -event.deltaY);
    }
  };

  // Listeners are bound once, so they reach the latest of these through a ref.
  const act = useRef<Actions>({ apply, fit, pan, wheel, zoomAt, zoomBy });

  const size = useRef("");

  // Every render: the latest actions for the listeners, and a refit while frames grow under a
  // camera nobody has moved yet.
  useLayoutEffect(() => {
    act.current = { apply, fit, pan, wheel, zoomAt, zoomBy };

    const now = `${laid.width}x${laid.height}`;

    if (now !== size.current && !moved.current) {
      size.current = now;
      act.current.fit(false);
    }
  });

  useEffect(
    () => () => {
      clearTimeout(settle.current);
    },
    []
  );

  return { act, cam, label, stage, view, world };
};

// Safari's own pinch would zoom the whole page; the ctrl wheel already handles it.
const preventDefault = (event: Event): void => {
  event.preventDefault();
};

// The stage's own listeners: wheel, drag, pinch, keys and its size.
const bindStage = (
  box: HTMLDivElement,
  act: RefObject<Actions>
): (() => void) => {
  const at = (event: {
    clientX: number;
    clientY: number;
  }): [number, number] => {
    const rect = box.getBoundingClientRect();

    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  const onWheel = (event: WheelEvent): void => {
    act.current.wheel(event, ...at(event));
  };

  const pointers = new Map<number, { x: number; y: number }>();
  let spread = 0;

  const onDown = (event: PointerEvent): void => {
    if (event.target instanceof Element && event.target.closest("[data-ui]")) {
      return;
    }

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    box.setPointerCapture(event.pointerId);
    spread = 0;
  };

  const onMove = (event: PointerEvent): void => {
    const last = pointers.get(event.pointerId);

    if (!last) {
      return;
    }

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const [a, b] = [...pointers.values()];

    if (a && b) {
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 };

      if (spread) {
        act.current.zoomAt(...at(mid), gap / spread);
      }

      spread = gap;
    } else {
      act.current.pan(event.clientX - last.x, event.clientY - last.y);
    }
  };

  const onUp = (event: PointerEvent): void => {
    pointers.delete(event.pointerId);
    spread = 0;
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey || typing(event)) {
      return;
    }

    if (event.key === "+" || event.key === "=") {
      act.current.zoomBy(1.25);
    } else if (event.key === "-") {
      act.current.zoomBy(0.8);
    } else if (event.key === "1") {
      act.current.fit();
    }
  };

  const sized = new ResizeObserver(() => {
    act.current.apply();
  });

  box.addEventListener("wheel", onWheel, { passive: false });
  box.addEventListener("pointerdown", onDown);
  box.addEventListener("pointermove", onMove);
  box.addEventListener("pointerup", onUp);
  box.addEventListener("pointercancel", onUp);
  box.addEventListener("gesturestart", preventDefault);
  window.addEventListener("keydown", onKey);
  sized.observe(box);

  return () => {
    box.removeEventListener("wheel", onWheel);
    box.removeEventListener("pointerdown", onDown);
    box.removeEventListener("pointermove", onMove);
    box.removeEventListener("pointerup", onUp);
    box.removeEventListener("pointercancel", onUp);
    box.removeEventListener("gesturestart", preventDefault);
    window.removeEventListener("keydown", onKey);
    sized.disconnect();
  };
};

const isNavigation = (value: unknown): value is FrameNavigation =>
  value instanceof EventTarget && "canGoBack" in value && "back" in value;

const navigationOf = (win: Window | null | undefined) => {
  const value: unknown = win ? Reflect.get(win, "navigation") : undefined;

  return isNavigation(value) ? value : undefined;
};

type Control = "back" | "forward" | "reload";

// The frame bar's browser controls, acting on the frame's own document.
const steer = (iframe: HTMLIFrameElement | null, action: Control): void => {
  const win = iframe?.contentWindow;

  if (action === "reload") {
    win?.location.reload();
  } else if (action === "back") {
    navigationOf(win)?.back();
  } else {
    navigationOf(win)?.forward();
  }
};

// A frame's document never hears the canvas's listeners, so each gets them: the wheel moves the
// camera from inside a frame too, the frame reports its height, and it wears the canvas's theme.
const bindFrame = (
  iframe: HTMLIFrameElement,
  name: string,
  act: RefObject<Actions>,
  cam: RefObject<Camera>,
  setHeights: Dispatch<SetStateAction<Heights>>,
  setHistory: Dispatch<SetStateAction<History>>
): (() => void) | undefined => {
  const win = iframe.contentWindow;
  const doc = iframe.contentDocument;

  if (!win || !doc) {
    return undefined;
  }

  const onWheel = (event: WheelEvent): void => {
    const rect = iframe.getBoundingClientRect();
    const { k } = cam.current;

    act.current.wheel(
      event,
      rect.left + event.clientX * k,
      rect.top + event.clientY * k
    );
  };

  const measure = (): void => {
    const h = Math.ceil(doc.body.scrollHeight);

    if (h > 0) {
      setHeights((all) => (all[name] === h ? all : { ...all, [name]: h }));
    }
  };

  const theme = (): void => {
    doc.documentElement.dataset.theme =
      document.documentElement.dataset.theme ?? "light";
  };

  const nav = navigationOf(win);

  const moved = (): void => {
    setHistory({
      back: nav?.canGoBack ?? false,
      forward: nav?.canGoForward ?? false,
    });
  };

  const sized = new ResizeObserver(measure);
  const themed = new MutationObserver(theme);

  nav?.addEventListener("currententrychange", moved);
  moved();
  win.addEventListener("wheel", onWheel, { passive: false });
  sized.observe(doc.body);

  themed.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
    attributes: true,
  });

  theme();
  measure();

  return () => {
    nav?.removeEventListener("currententrychange", moved);
    win.removeEventListener("wheel", onWheel);
    sized.disconnect();
    themed.disconnect();
  };
};

type CanvasFrameProps = {
  frame: Placed;
  page: string;
  visible: boolean;
  act: RefObject<Actions>;
  cam: RefObject<Camera>;
  setHeights: Dispatch<SetStateAction<Heights>>;
};

const CanvasFrame = ({
  frame,
  page,
  visible,
  act,
  cam,
  setHeights,
}: CanvasFrameProps) => {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [seen, setSeen] = useState(false);
  const [loads, setLoads] = useState(0);
  const [history, setHistory] = useState<History>({
    back: false,
    forward: false,
  });
  const src = `/canvas/${page}/${frame.name}`;
  const controls: { action: Control; off: boolean }[] = [
    { action: "back", off: !history.back },
    { action: "forward", off: !history.forward },
    { action: "reload", off: loads === 0 },
  ];

  if (visible && !seen) {
    setSeen(true);
  }

  useEffect(
    () =>
      loads > 0 && iframe.current
        ? bindFrame(
            iframe.current,
            frame.name,
            act,
            cam,
            setHeights,
            setHistory
          )
        : undefined,
    [act, cam, frame.name, loads, setHeights]
  );

  return (
    <figure
      className="cv-frame"
      style={{ left: frame.x, top: frame.y, width: W }}
    >
      <figcaption className="cv-frame-bar">
        <div className="cv-frame-bar-inner">
          <div data-ui className="cv-frame-controls">
            {controls.map(({ action, off }) => (
              <button
                key={action}
                type="button"
                className="cv-icon-btn"
                aria-label={`${action} in ${frame.name}`}
                disabled={off}
                onClick={() => {
                  steer(iframe.current, action);
                }}
              >
                <Icon name={action} />
              </button>
            ))}
            <span aria-hidden="true" className="cv-frame-rule" />
          </div>
          <span className="cv-frame-name">{frame.name}</span>
          <span className="cv-frame-idea">{frame.idea}</span>
          <a
            data-ui
            className="cv-icon-btn"
            href={src}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="open" />
            <span className="sr-only">{`open ${frame.name} in a new tab`}</span>
          </a>
        </div>
      </figcaption>
      <div className="cv-frame-body" style={{ height: frame.h }}>
        {seen ? (
          <iframe
            ref={iframe}
            title={frame.idea}
            src={src}
            hidden={!visible}
            onLoad={() => {
              setLoads((n) => n + 1);
            }}
          />
        ) : null}
      </div>
    </figure>
  );
};

type CanvasProps = { page: Page };

const Canvas = ({ page }: CanvasProps) => {
  const [heights, setHeights] = useState<Heights>({});
  const laid = plan(page, heights);
  const { act, cam, label, stage, view, world } = useCamera(laid);

  useEffect(
    () => (stage.current ? bindStage(stage.current, act) : undefined),
    [act, stage]
  );

  return (
    <div ref={stage} className="cv-canvas">
      <h1 className="sr-only">{`brand canvas: ${page.title}`}</h1>
      <div ref={world} className="cv-world">
        {laid.frames.map((frame) => (
          <CanvasFrame
            key={frame.name}
            frame={frame}
            page={page.slug}
            visible={onScreen(frame, view)}
            act={act}
            cam={cam}
            setHeights={setHeights}
          />
        ))}
      </div>

      {page.frames.length === 0 ? (
        <p className="cv-empty">no frames on this page yet.</p>
      ) : null}

      <PageNav current={page} view="canvas" />
      <div data-ui className="cv-top-right">
        <ThemeSwitch />
      </div>
      <div data-ui className="cv-menu cv-zoom">
        <button
          type="button"
          className="cv-icon-btn"
          aria-label="zoom out"
          onClick={() => {
            act.current.zoomBy(0.8);
          }}
        >
          <Icon name="minus" />
        </button>
        <span ref={label} className="cv-zoom-label" />
        <button
          type="button"
          className="cv-icon-btn"
          aria-label="zoom in"
          onClick={() => {
            act.current.zoomBy(1.25);
          }}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          className="cv-text-btn"
          onClick={() => {
            act.current.fit();
          }}
        >
          fit all
        </button>
      </div>
    </div>
  );
};

export { Canvas };
