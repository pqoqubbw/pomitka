import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Person = {
  name: string;
  role: string;
  since: string;
  hue: number;
  alt: boolean;
};

const PEOPLE: Person[] = [
  {
    alt: true,
    hue: 20,
    name: "mira okafor",
    role: "design",
    since: "member since 2021",
  },
  {
    alt: false,
    hue: 140,
    name: "jun takeda",
    role: "engineering",
    since: "member since 2022",
  },
  {
    alt: true,
    hue: 260,
    name: "lena vogel",
    role: "research",
    since: "member since 2023",
  },
  {
    alt: true,
    hue: 320,
    name: "sam ortiz",
    role: "support",
    since: "member since 2024",
  },
];

const STRESS_STEPS = [1000, 10_000, 100_000];

const avatar = (hue: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="oklch(0.8 0.1 ${hue})"/><circle cx="20" cy="16" r="7" fill="oklch(0.6 0.12 ${hue})"/><rect x="8" y="26" width="24" height="16" rx="8" fill="oklch(0.6 0.12 ${hue})"/></svg>`
  )}`;

const SearchIcon = () => (
  <svg
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
  >
    <circle cx="8" cy="8" r="5" />
    <path d="m12 12 3.5 3.5" />
  </svg>
);

const CloseIcon = () => (
  <svg
    viewBox="0 0 10 10"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
  >
    <path d="m2.5 2.5 5 5m0-5-5 5" />
  </svg>
);

const DotsIcon = () => (
  <svg viewBox="0 0 10 10" fill="currentColor">
    <circle cx="2" cy="5" r="1" />
    <circle cx="5" cy="5" r="1" />
    <circle cx="8" cy="5" r="1" />
  </svg>
);

const PenIcon = () => (
  <svg
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M7.5 2.5 9.5 4.5 4 10H2V8z" />
  </svg>
);

const TrashIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);

const StarIcon = () => (
  <svg
    viewBox="0 0 14 14"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.3"
    strokeLinejoin="round"
  >
    <path d="m7 1.8 1.6 3.3 3.6.5-2.6 2.5.6 3.6L7 10l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" />
  </svg>
);

const SENDERS = ["mira", "jun", "lena", "sam", "ops bot", "billing"];

const Inbox = () => (
  <div className="inbox">
    {Array.from({ length: 40 }, (_, i) => (
      <div className="mail" key={i}>
        <span className="from">{SENDERS[i % SENDERS.length]}</span>
        <span className={i % 7 === 3 ? "subject dim" : "subject"}>
          {i % 7 === 3
            ? "archived thread, too faint to read"
            : `weekly sync notes, part ${i + 1}`}
        </span>
        {i % 9 === 4 ? (
          <button className="star" type="button">
            <StarIcon />
          </button>
        ) : (
          <button aria-label="star" className="star" type="button">
            <StarIcon />
          </button>
        )}
      </div>
    ))}
  </div>
);

const listenForOutsidePointer = (onOutside: () => void): (() => void) => {
  const close = (event: MouseEvent) => {
    const { target } = event;

    if (target instanceof Element && !target.closest(".menu, .menu-trigger")) {
      onOutside();
    }
  };

  document.addEventListener("pointerdown", close);

  return () => {
    document.removeEventListener("pointerdown", close);
  };
};

const Menu = () => {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(
    () =>
      open
        ? listenForOutsidePointer(() => {
            setOpen(false);
          })
        : undefined,
    [open]
  );

  const toggle = () => {
    const r = trigger.current?.getBoundingClientRect();

    if (r) {
      setPosition({ left: r.left + scrollX, top: r.bottom + scrollY + 6 });
    }

    setOpen((value) => !value);
  };

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="chip menu-trigger"
        onClick={toggle}
        ref={trigger}
        type="button"
      >
        more actions
      </button>
      {open &&
        createPortal(
          <div
            className="menu"
            role="menu"
            style={{ left: position.left, top: position.top }}
          >
            <button
              onClick={() => {
                setOpen(false);
              }}
              role="menuitem"
              type="button"
            >
              rename
            </button>
            <button
              onClick={() => {
                setOpen(false);
              }}
              role="menuitem"
              type="button"
            >
              duplicate
            </button>
            <button
              onClick={() => {
                setOpen(false);
              }}
              role="menuitem"
              type="button"
            >
              <TrashIcon />
            </button>
          </div>,
          document.body
        )}
    </>
  );
};

const Stress = () => {
  const [count, setCount] = useState(0);
  const [ms, setMs] = useState(0);
  const started = useRef(0);

  useEffect(() => {
    const begin = started.current;

    if (begin === 0) {
      return;
    }

    started.current = 0;

    requestAnimationFrame(() => {
      setMs(Math.round(performance.now() - begin));
    });
  });

  const set = useCallback((value: number) => {
    started.current = performance.now();
    setCount(value);
  }, []);

  return (
    <>
      <div className="stress-bar">
        {STRESS_STEPS.map((step) => (
          <button
            className="chip"
            key={step}
            onClick={() => {
              set(step);
            }}
            type="button"
          >
            {step.toLocaleString("en-US")} blocks
          </button>
        ))}
        <button
          className="chip"
          onClick={() => {
            set(0);
          }}
          type="button"
        >
          clear
        </button>
        {count > 0 && (
          <span className="meta">
            {count.toLocaleString("en-US")} blocks, every 97th fails contrast,
            react render {ms} ms
          </span>
        )}
      </div>
      {count > 0 && (
        <div className="grid">
          {Array.from({ length: count }, (_, i) => (
            <div className={i % 97 === 13 ? "bad block" : "block"} key={i}>
              block {i + 1}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

const App = () => {
  const [dark, setDark] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  return (
    <div className="page">
      <header className="top">
        <a className="logo" href="#top">
          orbit
        </a>
        <nav className="nav" aria-label="main">
          <a href="#team">team</a>
          <a href="#settings">settings</a>
          <a href="#stress">stress</a>
        </nav>
        <button className="icon-btn" type="button">
          <SearchIcon />
        </button>
        <button
          className="pill-btn"
          onClick={() => {
            setDark((value) => !value);
          }}
          type="button"
        >
          {dark ? "light mode" : "dark mode"}
        </button>
        <img className="avatar" src={avatar(60)} />
      </header>

      <section className="hero">
        <h1>ship docs your team actually reads</h1>
        <p className="lede">
          orbit keeps every page in sync with the code, so nobody has to ask
          twice where things live.
        </p>
        <div className="actions">
          <button className="primary" type="button">
            start free
          </button>
          <a className="secondary" href="#team">
            see the team
          </a>
          <button className="ghost-disabled" disabled type="button">
            coming soon
          </button>
        </div>
        <div className="promo">new: live previews for every pull request</div>
      </section>

      <h2 id="team">team</h2>
      <p className="note">
        names are fine, roles are too faint. the tiny pair of buttons is too
        small and too close; the lone pen button is small too, but it has room
        around it, so it passes.
      </p>
      <div className="cards">
        {PEOPLE.map((person) => (
          <div className="card" key={person.name}>
            {person.alt ? (
              <img alt={person.name} src={avatar(person.hue)} />
            ) : (
              <img src={avatar(person.hue)} />
            )}
            <div className="who">
              <strong>{person.name}</strong>
              <span>{person.role}</span>
              <span className="since">{person.since}</span>
            </div>
            {person.name === "mira okafor" ? (
              <button
                aria-label={`edit ${person.name}`}
                className="lonely"
                type="button"
              >
                <PenIcon />
              </button>
            ) : (
              <div className="mini">
                <button aria-label={`message ${person.name}`} type="button">
                  <DotsIcon />
                </button>
                <button aria-label={`remove ${person.name}`} type="button">
                  <CloseIcon />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 id="settings">settings</h2>
      <p className="note">
        open the menu and hover the link: issues appear live and land in the
        timeline.
      </p>
      <div className="form">
        <div className="field">
          <label htmlFor="workspace">workspace name</label>
          <input defaultValue="orbit" id="workspace" />
        </div>
        <div className="field">
          <span className="label">billing email</span>
          <input type="email" />
        </div>
        <div className="field">
          <input placeholder="search members" />
        </div>
        <div className="field">
          <label htmlFor="code">invite code</label>
          <input id="code" />
          <input id="code" placeholder="backup code" />
        </div>
        <div className="row">
          <div
            className="fake-check"
            data-on={checked}
            onClick={() => {
              setChecked((value) => !value);
            }}
            role="checkbox"
            tabIndex={0}
          >
            <i />
            remember me
          </div>
          <div className="chip" role="buton" tabIndex={0}>
            save draft
          </div>
          <button
            ref={(node) => {
              node?.setAttribute("aria-expanded", "yes");
            }}
            className="chip"
            type="button"
          >
            advanced
          </button>
          <span aria-label="status" className="chip">
            synced
          </span>
          <button {...{ "aria-lable": "help" }} className="chip" type="button">
            help
          </button>
          <div className="menu-wrap">
            <Menu />
          </div>
          <a className="hover-link" href="#pricing">
            hover me
          </a>
        </div>
      </div>

      <h2>structure</h2>
      <div className="structure">
        <div>
          <li>an orphan list item</li>
        </div>
        <div aria-hidden="true">
          decorative row with a <a href="#oops">focusable link</a> inside
        </div>
        <a href="#card">
          card link with a <button type="button">button inside</button>
        </a>
        <span className="sr-only">screen reader only text is skipped</span>
        <div className="collapsed">
          collapsed text with zero height is skipped
        </div>
      </div>

      <h2>inner scroll</h2>
      <p className="note">
        this box scrolls on its own. its highlights live in a layer the browser
        moves with it.
      </p>
      <Inbox />

      <h2 id="stress">stress</h2>
      <p className="note">
        the overlay only draws what is on screen, and the audit runs in 5 ms
        slices, so scrolling stays smooth while it checks.
      </p>
      <Stress />
    </div>
  );
};

export { App };
