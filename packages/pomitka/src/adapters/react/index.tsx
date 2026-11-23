"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import type { WcagVersion } from "../../core/wcag";
import { warnNotStarted } from "../../hosts/boot";
import { start } from "../../index";
import type { Instance as Controller } from "../../instance";
import { noop } from "../../noop";
import type { Rule, Target, TargetSize } from "../../types";

type PomitkaProps = {
  root?: RefObject<Element | null>;
  ignore?: string[];
  level?: Target;
  wcag?: WcagVersion;
  targetSize?: TargetSize;
  rules?: readonly Rule[];
  live?: boolean | { port?: number };
};

type Kept = {
  instance: Controller;
  key: string;
  root: Element | null;
  rules: readonly Rule[] | undefined;
  timer: number;
};

const KEEP_MS = 250;

let kept: Kept | null = null;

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
  key: string,
  root: Element | null,
  rules: readonly Rule[] | undefined
): Controller | null => {
  const held = kept;

  if (
    !held ||
    held.key !== key ||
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
  key: string,
  root: Element | null,
  rules: readonly Rule[] | undefined
): void => {
  release();

  kept = {
    instance,
    key,
    root,
    rules,
    timer: window.setTimeout(release, KEEP_MS),
  };
};

const safeStart = (options: Parameters<typeof start>[0]): Controller => {
  try {
    return start(options);
  } catch (error) {
    warnNotStarted(error);

    return noop;
  }
};

const Pomitka = ({
  ignore,
  level,
  live,
  root,
  rules,
  targetSize,
  wcag,
}: PomitkaProps): null => {
  const controller = useRef<Controller | null>(null);
  const latest = useRef({ ignore, level, live, rules, targetSize, wcag });
  const key = [
    JSON.stringify(ignore ?? []),
    wcag ?? "2.2",
    targetSize ?? 24,
    rules?.map((rule) => rule.meta.id).join(",") ?? "",
    JSON.stringify(live ?? null),
  ].join("|");

  useEffect(() => {
    latest.current = { ignore, level, live, rules, targetSize, wcag };
  });

  useEffect(() => {
    const {
      ignore: skipped,
      level: initial,
      live: bridge,
      rules: custom,
      targetSize: size,
      wcag: version,
    } = latest.current;
    const element = root?.current ?? null;
    const instance =
      reclaim(key, element, custom) ??
      safeStart({
        ignore: skipped ?? [],
        ...(initial ? { level: initial } : {}),
        ...(version ? { wcag: version } : {}),
        ...(size ? { targetSize: size } : {}),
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
      keep(instance, key, element, custom);
    };
  }, [key, root]);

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
