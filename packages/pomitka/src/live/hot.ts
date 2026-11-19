type Hot = {
  send: (event: string, data?: unknown) => void;
  on: (event: string, listener: (data: unknown) => void) => void;
};

const isHot = (value: unknown): value is Hot =>
  typeof value === "object" &&
  value !== null &&
  "send" in value &&
  "on" in value &&
  typeof value.send === "function" &&
  typeof value.on === "function";

const hotChannel = (): Hot | null => {
  const hot = (import.meta as { hot?: unknown }).hot;

  return isHot(hot) ? hot : null;
};

export type { Hot };
export { hotChannel };
