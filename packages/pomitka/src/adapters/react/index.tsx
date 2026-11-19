"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { start } from "../../index";
import type { Instance as Controller } from "../../instance";
import { noop } from "../../noop";
import type { Rule, Target } from "../../types";

type PomitkaProps = {
  root?: RefObject<Element | null>;
  ignore?: string[];
  level?: Target;
  rules?: readonly Rule[];
  live?: boolean | { port?: number };
};

type Kept = {
  instance: Controller;
  ignore: string;
  root: Element | null;
  rules: readonly Rule[] | undefined;
  timer: number;
};

const KEEP_MS = 250;

let kept: Kept | null = null;

const parseList = (json: string): string[] => {
  const value: unknown = JSON.parse(json);

  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
};

const sameRules = (
  a: readonly Rule[] | undefined,
  b: readonly Rule[] | undefined
): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.length === b.length &&
    a.every((rule, index) => rule === b[index]));

const release = (): void => {
  const held = kept;

  kept = null;

  if (held) {
    window.clearTimeout(held.timer);
    held.instance.destroy();
  }
};

const reclaim = (
  ignore: string,
  root: Element | null,
  rules: readonly Rule[] | undefined
): Controller | null => {
  const held = kept;

  if (
    !held ||
    held.ignore !== ignore ||
    held.root !== root ||
    !sameRules(held.rules, rules) ||
    held.instance.destroyed()
  ) {
    release();

    return null;
  }

  kept = null;
  window.clearTimeout(held.timer);

  return held.instance;
};

const keep = (
  instance: Controller,
  ignore: string,
  root: Element | null,
  rules: readonly Rule[] | undefined
): void => {
  release();

  kept = {
    ignore,
    instance,
    root,
    rules,
    timer: window.setTimeout(release, KEEP_MS),
  };
};

const safeStart = (options: Parameters<typeof start>[0]): Controller => {
  try {
    return start(options);
  } catch (error) {
    console.warn(
      "pomitka: could not start, so it stays off on this page",
      error
    );

    return noop;
  }
};

const Pomitka = ({ ignore, level, live, root, rules }: PomitkaProps): null => {
  const controller = useRef<Controller | null>(null);
  const latest = useRef({ level, live, rules });
  const ignoreKey = JSON.stringify(ignore ?? []);

  useEffect(() => {
    latest.current = { level, live, rules };
  });

  useEffect(() => {
    const { level: initial, live: bridge, rules: custom } = latest.current;
    const element = root?.current ?? null;
    const instance =
      reclaim(ignoreKey, element, custom) ??
      safeStart({
        ignore: parseList(ignoreKey),
        ...(initial ? { level: initial } : {}),
        ...(element ? { root: element } : {}),
        ...(custom ? { rules: custom } : {}),
        ...(bridge === undefined ? {} : { live: bridge }),
      });

    if (initial && instance.level() !== initial) {
      instance.setLevel(initial);
    }

    controller.current = instance;

    return () => {
      controller.current = null;
      keep(instance, ignoreKey, element, custom);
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
