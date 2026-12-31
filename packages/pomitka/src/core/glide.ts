import { playingOn } from "./animated";
import { DOC } from "./doc";
import { flatParentOf } from "./el";

const leftOf = (animation: Animation): number => {
  const { currentTime, effect, playbackRate, playState, timeline } = animation;
  const end = effect?.getComputedTiming().endTime;

  if (
    playState !== "running" ||
    timeline !== DOC.timeline(document) ||
    typeof end !== "number" ||
    typeof currentTime !== "number" ||
    !Number.isFinite(end) ||
    playbackRate === 0
  ) {
    return 0;
  }

  const left = playbackRate > 0 ? end - currentTime : currentTime;

  return Math.max(0, left / Math.abs(playbackRate));
};

const glidesFor = (el: Element): number => {
  let longest = 0;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    for (const animation of playingOn(at)) {
      longest = Math.max(longest, leftOf(animation));
    }
  }

  return longest;
};

export { glidesFor };
