"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { start } from "./index";
import type { Virka as Controller } from "./lens";
import type { Rule, Target } from "./types";

type VirkaProps = {
  root?: RefObject<Element | null>;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
};

const Virka = ({ ignore, level, root, rules }: VirkaProps): null => {
  const controller = useRef<Controller | null>(null);
  const ignoreKey = JSON.stringify(ignore ?? []);

  useEffect(() => {
    const instance = start({
      ignore: JSON.parse(ignoreKey) as string[],
      ...(root?.current ? { root: root.current } : {}),
      ...(rules ? { rules } : {}),
    });

    controller.current = instance;

    return () => {
      instance.stop();
      controller.current = null;
    };
  }, [ignoreKey, root, rules]);

  useEffect(() => {
    if (level) {
      controller.current?.setLevel(level);
    }
  }, [level]);

  return null;
};

export type { VirkaProps };
export { Virka };
