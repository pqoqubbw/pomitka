import { start } from "pomitka";
import { attachOverlay } from "pomitka/core";
import { useEffect } from "react";

type NextProps = { level?: "aa" | "aaa" };

const Next = ({ level }: NextProps): null => {
  useEffect(() => {
    const instance = start({ overlay: false, ...(level ? { level } : {}) });
    const detach = attachOverlay(instance, {
      levelLocked: level !== undefined,
      ui: "next",
    });

    return () => {
      detach();
      instance.destroy();
    };
  }, [level]);

  return null;
};

export { Next };
