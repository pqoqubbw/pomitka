// The brand canvas's pages, in order. A page is built from row folders,
// `<page>/<NN>-<topic>/`, each with an `ideas.ts` ({ row, line, frames: [name, idea][] }) and one
// `.tsx` per frame whose default export is the frame. Only the small ideas files load with the
// registry; a frame's code loads when it is shown. Each row is also a chapter of the page read as
// one long page: the topic its title, `line` its one line.
import { lazy } from "react";
import type { ComponentType, LazyExoticComponent } from "react";

import type { IconName } from "./icons";

type Ideas = { row: number; line: string; frames: [string, string][] };

type Chapter = { slug: string; title: string; line: string };

type Module = { default: ComponentType };

type Frame = {
  name: string;
  idea: string;
  row: number;
  chapter: Chapter;
  load: () => Promise<Module>;
  View: LazyExoticComponent<ComponentType>;
};

type Page = { slug: string; title: string; icon: IconName; frames: Frame[] };

const rows = (
  ideas: Record<string, Ideas>,
  files: Record<string, () => Promise<Module>>
): Frame[] =>
  Object.entries(ideas)
    .toSorted(([, a], [, b]) => a.row - b.row)
    .flatMap(([path, { row, line, frames }]) => {
      const dir = path.replace(/\/ideas\.ts$/u, "");
      const slug = dir.split("/").at(-1) ?? dir;
      const topic = slug.replace(/^\d+-/u, "");
      const chapter = {
        line,
        slug,
        title: `${topic.charAt(0).toUpperCase()}${topic.slice(1)}`,
      };

      return frames.flatMap(([name, idea]) => {
        const load = files[`${dir}/${name}.tsx`];

        return load
          ? [
              {
                View: lazy(load),
                chapter,
                idea,
                load,
                name: `${slug}-${name}`,
                row,
              },
            ]
          : [];
      });
    });

const PAGES: [Page, ...Page[]] = [
  {
    frames: rows(
      import.meta.glob<Ideas>("./context/*/ideas.ts", {
        eager: true,
        import: "default",
      }),
      import.meta.glob<Module>("./context/*/*.tsx")
    ),
    icon: "context",
    slug: "context",
    title: "Context",
  },
  {
    frames: rows(
      import.meta.glob<Ideas>("./logo/*/ideas.ts", {
        eager: true,
        import: "default",
      }),
      import.meta.glob<Module>("./logo/*/*.tsx")
    ),
    icon: "logo",
    slug: "logo",
    title: "Logo",
  },
];

const pageOf = (slug: string | undefined): Page =>
  PAGES.find((page) => page.slug === slug) ?? PAGES[0];

export type { Chapter, Frame, Ideas, Page };
export { PAGES, pageOf };
