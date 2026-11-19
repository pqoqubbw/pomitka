// The one page menu, the same wherever the canvas shows: each page with its icon and frame count,
// then the other way to read the current page. The canvas floats it top left; the long page sets
// it in its header.
import { Icon } from "./icons";
import { PAGES } from "./registry";
import type { Page } from "./registry";

type PageNavProps = { current: Page; view: "canvas" | "page" };

const PageNav = ({ current, view }: PageNavProps) => (
  <nav aria-label="canvas pages" data-ui className="cv-menu cv-page-nav">
    {PAGES.map((page) => (
      <a
        key={page.slug}
        href={`/canvas/${page.slug}`}
        aria-current={
          view === "canvas" && page.slug === current.slug ? "page" : undefined
        }
        className="cv-item"
      >
        <Icon name={page.icon} />
        {page.title}
        <span className="cv-count">{page.frames.length}</span>
      </a>
    ))}
    {current.frames.length > 0 ? (
      <>
        <span aria-hidden="true" className="cv-divider" />
        {view === "canvas" ? (
          <a href={`/canvas/${current.slug}/page`} className="cv-item">
            <Icon name="page" />
            read as a page
          </a>
        ) : (
          <a href={`/canvas/${current.slug}`} className="cv-item">
            <Icon name="canvas" />
            open the canvas
          </a>
        )}
      </>
    ) : null}
  </nav>
);

export { PageNav };
