import { DRAG_SAMPLE_MS, DRAG_SLOP, DRAG_SLOP_TOUCH, EASE } from "../metrics";
import type { Corner } from "../shell/types";
import { ZERO, aimOf, freshOf, snapMs, velocityOf } from "./aim";
import type { Point, Sample } from "./aim";

type DragOptions = {
  readonly handle: HTMLElement;
  readonly corner: () => Corner;
  readonly moving: () => boolean;
  readonly lift: () => void;
  readonly aim: (corner: Corner) => void;
  readonly drop: (corner: Corner) => void;
};

type Drag = {
  readonly lifted: () => boolean;
  readonly swallows: () => boolean;
  readonly cancel: () => boolean;
  readonly destroy: () => void;
};

const shiftOf = (node: HTMLElement): Point => {
  const [x = 0, y = 0] = getComputedStyle(node)
    .translate.split(" ")
    .map((value) => Number(value.replace("px", "")) || 0);

  return { x, y };
};

const createDrag = (options: DragOptions): Drag => {
  const { handle } = options;
  let pointer = -1;
  let press = ZERO;
  let start = ZERO;
  let lifted = false;
  let samples: Sample[] = [];
  let aimed: Corner | null = null;
  let snap: Animation | null = null;
  let swallow = false;
  let held = -1;
  let grabbed: HTMLElement = handle;
  let timer = 0;
  let idle = 0;

  const aimAt = (now: number): Corner => {
    const box = handle.getBoundingClientRect();

    return aimOf(
      { x: box.left + box.width / 2, y: box.top + box.height / 2 },
      velocityOf(samples, now),
      innerWidth,
      innerHeight
    );
  };

  const land = (corner: Corner, velocity: Point): void => {
    const before = handle.getBoundingClientRect();

    handle.style.translate = "";
    options.drop(corner);

    const after = handle.getBoundingClientRect();
    const from = { x: before.left - after.left, y: before.top - after.top };

    if (Math.hypot(from.x, from.y) < 0.5 || !options.moving()) {
      return;
    }

    const motion = handle.animate(
      [{ translate: `${from.x}px ${from.y}px` }, { translate: "0px 0px" }],
      { duration: snapMs(from, velocity), easing: EASE }
    );

    snap = motion;

    motion.addEventListener("finish", () => {
      if (snap === motion) {
        snap = null;
      }
    });
  };

  const reaim = (now: number): void => {
    const next = aimAt(now);

    if (next !== aimed) {
      aimed = next;
      options.aim(next);
    }
  };

  const release = (): void => {
    clearTimeout(timer);

    timer = window.setTimeout(() => {
      swallow = false;
    }, 0);
  };

  const end = (corner: Corner | null, now: number): void => {
    const was = lifted;
    const velocity = corner === null ? ZERO : velocityOf(samples, now);

    clearTimeout(idle);
    pointer = -1;
    lifted = false;
    samples = [];
    aimed = null;

    swallow ||= was;

    if (was || start !== ZERO) {
      start = ZERO;
      land(corner ?? options.corner(), velocity);
    }
  };

  const onDown = (event: PointerEvent): void => {
    if (
      !event.isTrusted ||
      !event.isPrimary ||
      event.button !== 0 ||
      pointer !== -1
    ) {
      return;
    }

    start = ZERO;
    held = -1;
    swallow = false;

    if (snap !== null) {
      start = shiftOf(handle);
      snap.cancel();
      snap = null;
      handle.style.translate = `${start.x}px ${start.y}px`;
    }

    pointer = event.pointerId;
    press = { x: event.clientX, y: event.clientY };

    grabbed =
      event.target instanceof Element
        ? (event.target.closest<HTMLElement>("button") ?? handle)
        : handle;

    try {
      grabbed.setPointerCapture(pointer);
    } catch {
      pointer = -1;
    }
  };

  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== pointer) {
      return;
    }

    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    const slop = event.pointerType === "touch" ? DRAG_SLOP_TOUCH : DRAG_SLOP;

    if (!lifted && Math.hypot(dx, dy) < slop) {
      return;
    }

    if (!lifted) {
      lifted = true;
      grabbed.focus({ preventScroll: true });
      options.lift();
    }

    handle.style.translate = `${start.x + dx}px ${start.y + dy}px`;

    samples = [
      ...freshOf(samples, event.timeStamp),
      { t: event.timeStamp, x: event.clientX, y: event.clientY },
    ];

    reaim(event.timeStamp);
    clearTimeout(idle);

    idle = window.setTimeout(() => {
      if (lifted) {
        reaim(performance.now());
      }
    }, DRAG_SAMPLE_MS);
  };

  const onUp = (event: PointerEvent): void => {
    if (event.pointerId === pointer) {
      end(lifted ? aimAt(event.timeStamp) : null, event.timeStamp);
      release();
    } else if (event.pointerId === held) {
      held = -1;
      release();
    }
  };

  const onLost = (event: PointerEvent): void => {
    if (event.pointerId === pointer || event.pointerId === held) {
      held = -1;
      end(null, event.timeStamp);
      release();
    }
  };

  const cancel = (): boolean => {
    if (!lifted) {
      return false;
    }

    held = pointer;
    end(null, performance.now());

    return true;
  };

  const listeners = [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onLost],
    ["lostpointercapture", onLost],
  ] as const;

  for (const [type, listener] of listeners) {
    handle.addEventListener(type, listener);
  }

  const onBlur = (): void => {
    cancel();
  };

  handle.addEventListener("focusout", onBlur);

  return {
    cancel,
    destroy: () => {
      clearTimeout(timer);
      clearTimeout(idle);
      snap?.cancel();

      for (const [type, listener] of listeners) {
        handle.removeEventListener(type, listener);
      }

      handle.removeEventListener("focusout", onBlur);
    },
    lifted: () => lifted,
    swallows: () => swallow,
  };
};

export { createDrag };
