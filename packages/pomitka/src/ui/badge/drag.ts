import { WIN } from "../../core/win";
import { createChart } from "../chart";
import { DRAG_SLOP, DRAG_SLOP_TOUCH, EASE } from "../metrics";
import type { Corner } from "../shell/types";
import { ZERO, aimOf, freshOf, snapMs, velocityOf } from "./aim";
import type { Point, Sample } from "./aim";

type DragOptions = {
  readonly handle: HTMLElement;
  readonly corner: () => Corner;
  readonly moving: () => boolean;
  readonly lift: () => void;
  readonly drop: (corner: Corner) => void;
};

type Drag = {
  readonly lifted: () => boolean;
  readonly swallows: () => boolean;
  readonly cancel: () => boolean;
  readonly destroy: () => void;
};

type PointerStep<N extends string> = {
  readonly name: N;
  readonly pointer: PointerEvent;
};

type DragStep =
  | PointerStep<"down">
  | PointerStep<"move">
  | PointerStep<"up">
  | PointerStep<"lost">
  | { readonly name: "cancel" }
  | { readonly name: "settled" };

const shiftOf = (node: HTMLElement): Point => {
  const [x = 0, y = 0] = getComputedStyle(node)
    .translate.split(" ")
    .map((value) => Number(value.replace("px", "")) || 0);

  return { x, y };
};

const pointerOf = (event: DragStep | null): PointerEvent | null =>
  event !== null && "pointer" in event ? event.pointer : null;

const createDrag = (options: DragOptions): Drag => {
  const { handle } = options;
  let pointer = -1;
  let press = ZERO;
  let start = ZERO;
  let samples: Sample[] = [];
  let snap: Animation | null = null;
  let grabbed: HTMLElement = handle;
  let timer = 0;

  const aimAt = (now: number): Corner => {
    const box = handle.getBoundingClientRect();

    return aimOf(
      { x: box.left + box.width / 2, y: box.top + box.height / 2 },
      velocityOf(samples, now),
      WIN.innerWidth,
      WIN.innerHeight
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

  const follow = (event: PointerEvent): void => {
    handle.style.translate = `${start.x + event.clientX - press.x}px ${start.y + event.clientY - press.y}px`;

    samples = [
      ...freshOf(samples, event.timeStamp),
      { t: event.timeStamp, x: event.clientX, y: event.clientY },
    ];
  };

  const grab = (event: PointerEvent): boolean => {
    if (!event.isTrusted || !event.isPrimary || event.button !== 0) {
      return false;
    }

    press = { x: event.clientX, y: event.clientY };

    grabbed =
      event.target instanceof Element
        ? (event.target.closest<HTMLElement>("button") ?? handle)
        : handle;

    try {
      grabbed.setPointerCapture(event.pointerId);
    } catch {
      return false;
    }

    start = ZERO;

    if (snap !== null) {
      start = shiftOf(handle);
      snap.cancel();
      snap = null;
      handle.style.translate = `${start.x}px ${start.y}px`;
    }

    pointer = event.pointerId;

    return true;
  };

  const home = (): void => {
    if (start !== ZERO) {
      land(options.corner(), ZERO);
    }
  };

  const chart = createChart<DragStep>({
    children: {
      dragging: {
        enter: (event) => {
          grabbed.focus({ preventScroll: true });
          options.lift();

          const moved = pointerOf(event);

          if (moved) {
            follow(moved);
          }
        },
        exit: () => {
          samples = [];
          start = ZERO;
        },
        on: {
          cancel: () => {
            land(options.corner(), ZERO);
            chart.to("held");
          },
          lost: (event) => {
            if (event.pointer.pointerId === pointer) {
              land(options.corner(), ZERO);
              chart.to("released");
            }
          },
          move: (event) => {
            if (event.pointer.pointerId === pointer) {
              follow(event.pointer);
            }
          },
          up: (event) => {
            if (event.pointer.pointerId === pointer) {
              const now = event.pointer.timeStamp;

              land(aimAt(now), velocityOf(samples, now));
              chart.to("released");
            }
          },
        },
      },
      held: {
        on: {
          lost: (event) => {
            if (event.pointer.pointerId === pointer) {
              chart.to("released");
            }
          },
          up: (event) => {
            if (event.pointer.pointerId === pointer) {
              chart.to("released");
            }
          },
        },
      },
      idle: {
        enter: () => {
          pointer = -1;
        },
        on: {
          down: (event) => {
            if (grab(event.pointer)) {
              chart.to("pointing", event);
            }
          },
        },
      },
      pointing: {
        on: {
          lost: (event) => {
            if (event.pointer.pointerId === pointer) {
              home();
              chart.to("idle");
            }
          },
          move: (event) => {
            if (event.pointer.pointerId !== pointer) {
              return;
            }

            const { pointer: moved } = event;
            const slop =
              moved.pointerType === "touch" ? DRAG_SLOP_TOUCH : DRAG_SLOP;

            if (
              Math.hypot(moved.clientX - press.x, moved.clientY - press.y) >=
              slop
            ) {
              chart.to("dragging", event);
            }
          },
          up: (event) => {
            if (event.pointer.pointerId === pointer) {
              home();
              chart.to("idle");
            }
          },
        },
      },
      released: {
        enter: () => {
          pointer = -1;
          clearTimeout(timer);

          timer = window.setTimeout(() => {
            chart.send({ name: "settled" });
          }, 0);
        },
        exit: () => {
          clearTimeout(timer);
        },
        on: {
          down: (event) => {
            if (grab(event.pointer)) {
              chart.to("pointing", event);
            }
          },
          settled: () => {
            chart.to("idle");
          },
        },
      },
    },
    initial: "idle",
  });

  const listeners = [
    ["pointerdown", "down"],
    ["pointermove", "move"],
    ["pointerup", "up"],
    ["pointercancel", "lost"],
    ["lostpointercapture", "lost"],
  ] as const;

  const handlers = listeners.map(
    ([type, name]) =>
      [
        type,
        (event: PointerEvent): void => {
          chart.send({ name, pointer: event });
        },
      ] as const
  );

  for (const [type, handler] of handlers) {
    handle.addEventListener(type, handler);
  }

  const cancel = (): boolean => {
    if (!chart.isIn("dragging")) {
      return false;
    }

    chart.send({ name: "cancel" });

    return true;
  };

  const onBlur = (event: FocusEvent): void => {
    if (
      !(event.relatedTarget instanceof Node) ||
      !handle.contains(event.relatedTarget)
    ) {
      cancel();
    }
  };

  handle.addEventListener("focusout", onBlur);

  return {
    cancel,
    destroy: () => {
      clearTimeout(timer);
      snap?.cancel();

      for (const [type, handler] of handlers) {
        handle.removeEventListener(type, handler);
      }

      handle.removeEventListener("focusout", onBlur);
    },
    lifted: () => chart.isIn("dragging"),
    swallows: () =>
      chart.isIn("dragging") || chart.isIn("held") || chart.isIn("released"),
  };
};

export { createDrag };
