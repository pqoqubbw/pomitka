import { Pomitka } from "pomitka/react";
import { createElement, useEffect, useRef, useState } from "react";

import "./badge-lab.css";

type Tier = "fix" | "check" | "improve";

type Counts = Record<Tier, number>;

type Ground = { id: string; label: string; css: string };

const THEME_KEY = "pomitka:theme";
const CORNER_KEY = "pomitka:corner";
const MAX = 1200;
const STREAM_MS = 700;
const BURST_MS = 60;
const RAPID_MS = 40;
const PRESETS = [0, 1, 2, 9, 10, 99, 100, 999, 1000];
const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];
const TIERS: readonly { id: Tier; label: string }[] = [
  { id: "fix", label: "To fix" },
  { id: "check", label: "To check" },
  { id: "improve", label: "Improve" },
];
const GROUNDS: readonly Ground[] = [
  { css: "#ffffff", id: "white", label: "white" },
  { css: "#f6f5f2", id: "paper", label: "off-white" },
  { css: "#d9dde3", id: "gray", label: "gray" },
  { css: "#1b1d22", id: "ink", label: "near black" },
  { css: "#000000", id: "black", label: "black" },
  { css: "#2448d8", id: "brand", label: "saturated" },
  {
    css: "linear-gradient(135deg, #f7d9c4 0%, #c4d7f7 50%, #1f2a44 100%)",
    id: "gradient",
    label: "gradient",
  },
  {
    css: "repeating-linear-gradient(45deg, #111 0 14px, #f4f4f4 14px 28px)",
    id: "stripes",
    label: "busy",
  },
];
const ZERO: Counts = { check: 0, fix: 0, improve: 0 };

const clamp = (n: number): number => Math.max(0, Math.min(MAX, n));

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const store = (key: string, value: string | null): boolean => {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }

    return true;
  } catch {
    return false;
  }
};

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

type PlantedProps = { counts: Counts };

const Planted = ({ counts }: PlantedProps) => (
  <div className="lab-planted">
    {range(counts.fix).map((i) =>
      createElement("button", {
        className: "lab-fix",
        key: `f${i}`,
        type: "button",
      })
    )}
    {range(counts.check).map((i) => (
      <input className="lab-check" key={`c${i}`} placeholder="search" />
    ))}
    {range(counts.improve).map((i) => (
      <a className="lab-improve" href="#lab" key={`i${i}`} target="_blank">
        docs
      </a>
    ))}
  </div>
);

const BadgeLab = () => {
  const [counts, setCounts] = useState<Counts>({ ...ZERO, fix: 3 });
  const [ground, setGround] = useState(GROUNDS[0]?.id ?? "white");
  const [epoch, setEpoch] = useState(0);
  const [theme, setTheme] = useState(read(THEME_KEY) ?? "first run");
  const [stream, setStream] = useState(false);
  const timers = useRef<number[]>([]);

  const css = GROUNDS.find((g) => g.id === ground)?.css ?? "#ffffff";

  useEffect(() => {
    document.body.style.background = css;
    document.documentElement.style.background = css;
  }, [css]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!stream) {
        return;
      }

      const tier = TIERS[Math.floor(Math.random() * TIERS.length)]?.id ?? "fix";
      const step = Math.random() < 0.55 ? 1 : -1;

      setCounts((c) => ({ ...c, [tier]: clamp(c[tier] + step) }));
    }, STREAM_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [stream]);

  useEffect(
    () => () => {
      for (const t of timers.current) {
        window.clearTimeout(t);
      }
    },
    []
  );

  const remount = (): void => {
    setEpoch((e) => e + 1);
  };

  const pickTheme = (value: string | null): void => {
    store(THEME_KEY, value);
    setTheme(value ?? "first run");
    remount();
  };

  const pickCorner = (value: string): void => {
    store(CORNER_KEY, value);
    remount();
  };

  const set = (tier: Tier, n: number): void => {
    setCounts((c) => ({ ...c, [tier]: clamp(n) }));
  };

  const steps = (tier: Tier, by: number, times: number, gap: number): void => {
    for (const i of range(times)) {
      timers.current.push(
        window.setTimeout(() => {
          setCounts((c) => ({ ...c, [tier]: clamp(c[tier] + by) }));
        }, i * gap)
      );
    }
  };

  return (
    <main className="lab">
      <aside className="lab-panel">
        <h1>Badge lab</h1>
        <p className="lab-note">
          The badge counts real findings planted below. Theme and corner reload
          the overlay. Toggle reduced motion in DevTools → Rendering.
        </p>

        <section>
          <h2>Page background</h2>
          <div className="lab-row">
            {GROUNDS.map((g) => (
              <button
                aria-pressed={g.id === ground}
                key={g.id}
                onClick={() => {
                  setGround(g.id);
                }}
                type="button"
              >
                {g.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Theme ({theme})</h2>
          <div className="lab-row">
            <button
              onClick={() => {
                pickTheme("light");
              }}
              type="button"
            >
              light
            </button>
            <button
              onClick={() => {
                pickTheme("dark");
              }}
              type="button"
            >
              dark
            </button>
            <button
              onClick={() => {
                pickTheme(null);
              }}
              type="button"
            >
              first run
            </button>
          </div>
        </section>

        <section>
          <h2>Corner</h2>
          <div className="lab-row">
            {CORNERS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  pickCorner(c);
                }}
                type="button"
              >
                {c}
              </button>
            ))}
          </div>
        </section>

        {TIERS.map((t) => (
          <section key={t.id}>
            <h2>
              {t.label}: {counts[t.id]}
            </h2>
            <div className="lab-row">
              {PRESETS.map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    set(t.id, n);
                  }}
                  type="button"
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="lab-row">
              <button
                onClick={() => {
                  set(t.id, counts[t.id] + 1);
                }}
                type="button"
              >
                +1
              </button>
              <button
                onClick={() => {
                  set(t.id, counts[t.id] - 1);
                }}
                type="button"
              >
                −1
              </button>
              <button
                onClick={() => {
                  steps(t.id, 1, 10, BURST_MS);
                }}
                type="button"
              >
                +10 one by one
              </button>
              <button
                onClick={() => {
                  steps(t.id, 1, 5, RAPID_MS);
                }}
                type="button"
              >
                +5 rapid
              </button>
              <button
                onClick={() => {
                  steps(t.id, -1, 10, BURST_MS);
                }}
                type="button"
              >
                −10 one by one
              </button>
            </div>
          </section>
        ))}

        <section>
          <h2>Live</h2>
          <div className="lab-row">
            <button
              aria-pressed={stream}
              onClick={() => {
                setStream((s) => !s);
              }}
              type="button"
            >
              random changes
            </button>
            <button
              onClick={() => {
                setCounts(ZERO);
              }}
              type="button"
            >
              clear all
            </button>
          </div>
        </section>
      </aside>

      <Planted counts={counts} />
      <Pomitka key={epoch} />
    </main>
  );
};

export { BadgeLab };
