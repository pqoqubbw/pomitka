import { SEARCH as SEARCH_PATH } from "./glyphs";

const SearchIcon = () => (
  <svg
    aria-hidden="true"
    className="flex-none text-fg-muted"
    height="14"
    viewBox="0 0 20 20"
    width="14"
  >
    <path
      d={SEARCH_PATH}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
  </svg>
);

export { SearchIcon };
