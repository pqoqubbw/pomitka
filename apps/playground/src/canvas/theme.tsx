// Light, dark or the system's, for the canvas and every frame at once. It sets `data-theme` on the
// root, the playground's own switch (demo.css), and remembers the choice for frames opened alone.
import { useEffect, useState } from "react";

import { Icon } from "./icons";
import type { IconName } from "./icons";

type Theme = "light" | "dark" | "system";

const KEY = "pomitka-canvas:theme";
const DARK = "(prefers-color-scheme: dark)";

const THEMES: { value: Theme; icon: IconName }[] = [
  { icon: "sun", value: "light" },
  { icon: "moon", value: "dark" },
  { icon: "system", value: "system" },
];

const saved = (): Theme => {
  try {
    const value = localStorage.getItem(KEY);

    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
};

const applyTheme = (theme: Theme): void => {
  const dark =
    theme === "dark" || (theme === "system" && matchMedia(DARK).matches);

  document.documentElement.dataset.theme = dark ? "dark" : "light";
};

const ThemeSwitch = () => {
  const [theme, setTheme] = useState<Theme>(saved);

  useEffect(() => {
    applyTheme(theme);

    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // A blocked store only means the choice is not remembered.
    }

    const media = matchMedia(DARK);

    const follow = (): void => {
      applyTheme(theme);
    };

    media.addEventListener("change", follow);

    return () => {
      media.removeEventListener("change", follow);
    };
  }, [theme]);

  return (
    <fieldset className="cv-menu cv-row cv-fieldset">
      <legend className="sr-only">theme</legend>
      {THEMES.map((option) => (
        <button
          key={option.value}
          type="button"
          className="cv-icon-btn"
          aria-label={option.value}
          aria-pressed={theme === option.value}
          onClick={() => {
            setTheme(option.value);
          }}
        >
          <Icon name={option.icon} />
        </button>
      ))}
    </fieldset>
  );
};

export { ThemeSwitch, applyTheme, saved };
