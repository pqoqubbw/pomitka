"use client";

import { useEffect, useState } from "react";

type Item = { id: string; label: string };

type Props = {
  items: readonly Item[];
};

const BAND = "-12% 0px -78% 0px";

const Rail = ({ items }: Props) => {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const sections = items.flatMap((item) => {
      const node = document
        .querySelector(`#${CSS.escape(item.id)}`)
        ?.closest("section");

      return node === null || node === undefined ? [] : [node];
    });
    const end = document.querySelector(".pager");
    const seen = new Set<Element>();
    let atEnd = false;

    const pick = () => {
      const last = items.at(-1);

      if (atEnd && last !== undefined) {
        setActive(last.id);

        return;
      }

      const first = sections.find((section) => seen.has(section));
      const id = first?.getAttribute("aria-labelledby");

      if (id !== null && id !== undefined) {
        setActive(id);
      }
    };

    const band = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            seen.add(entry.target);
          } else {
            seen.delete(entry.target);
          }
        }

        pick();
      },
      { rootMargin: BAND }
    );
    const bottom = new IntersectionObserver(
      (entries) => {
        atEnd =
          window.scrollY > 0 &&
          entries.some((entry) => entry.intersectionRatio >= 1);

        pick();
      },
      { threshold: 1 }
    );

    for (const section of sections) {
      band.observe(section);
    }

    if (end !== null) {
      bottom.observe(end);
    }

    return () => {
      band.disconnect();
      bottom.disconnect();
    };
  }, [items]);

  return (
    <ul className="rail-list">
      {items.map((item) => (
        <li key={item.id}>
          <a
            aria-current={item.id === active ? "location" : undefined}
            className="rail-link"
            href={`#${item.id}`}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
};

export { Rail };
