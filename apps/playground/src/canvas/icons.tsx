// The canvas's few icons, drawn as the playground draws its own: a 16 grid, a 1.5 stroke.
type IconName =
  | "back"
  | "canvas"
  | "context"
  | "forward"
  | "reload"
  | "logo"
  | "open"
  | "page"
  | "plus"
  | "minus"
  | "sun"
  | "moon"
  | "system";

const PATHS: Record<IconName, string> = {
  back: "M10 3.5 5.5 8l4.5 4.5",
  canvas:
    "M2.5 2.5h4.5v4.5H2.5ZM9 2.5h4.5v4.5H9ZM2.5 9h4.5v4.5H2.5ZM9 9h4.5v4.5H9Z",
  context: "M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM8 7.5v3M8 5.25v.01",
  forward: "M6 3.5 10.5 8 6 12.5",
  logo: "M3 3h5v5H3ZM11 13.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  minus: "M4 8h8",
  moon: "M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z",
  open: "M9 3h4v4M13 3 7.5 8.5M11.5 9.5V13H3V4.5h3.5",
  page: "M4 2.5h5.5L12 5v8.5H4ZM6 8h4M6 10.5h4",
  plus: "M8 4v8M4 8h8",
  reload: "M12.75 8a4.75 4.75 0 1 1-1.4-3.36M12.75 2.75v2.5h-2.5",
  sun: "M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1",
  system: "M2.5 3.5h11v7h-11ZM6 13h4M8 10.5V13",
};

type IconProps = { name: IconName };

const Icon = ({ name }: IconProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={PATHS[name]} />
  </svg>
);

export type { IconName };
export { Icon };
