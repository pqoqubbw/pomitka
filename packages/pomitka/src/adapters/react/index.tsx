"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { start } from "../../index";
import type { Instance as Controller } from "../../instance";
import type { Rule, Target } from "../../types";

type PomitkaProps = {
  root?: RefObject<Element | null>;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
};

const parseList = (json: string): string[] => {
  const value: unknown = JSON.parse(json);

  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
};

const Pomitka = ({ ignore, level, root, rules }: PomitkaProps): null => {
  const controller = useRef<Controller | null>(null);
  const latest = useRef({ level, rules });
  const ignoreKey = JSON.stringify(ignore ?? []);

  useEffect(() => {
    latest.current = { level, rules };
  });

  useEffect(() => {
    const { level: initial, rules: custom } = latest.current;
    const instance = start({
      ignore: parseList(ignoreKey),
      ...(initial ? { level: initial } : {}),
      ...(root?.current ? { root: root.current } : {}),
      ...(custom ? { rules: custom } : {}),
    });

    controller.current = instance;

    return () => {
      instance.destroy();
      controller.current = null;
    };
  }, [ignoreKey, root]);

  useEffect(() => {
    const { current } = controller;

    if (level && current && current.level() !== level) {
      current.setLevel(level);
    }
  }, [level]);

  return null;
};

export type { PomitkaProps };
export { Pomitka };
