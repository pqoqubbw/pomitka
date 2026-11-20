import { commands } from "vitest/browser";

const engineName = (): string => {
  const agent = navigator.userAgent;

  if (agent.includes("Firefox")) {
    return "firefox";
  }

  return agent.includes("Chrome") ? "chromium" : "webkit";
};

const writeReport = async (name: string, rows: unknown): Promise<void> => {
  await commands.writeFile(
    `.vitest/${name}-${engineName()}.json`,
    JSON.stringify(rows, null, 1)
  );
};

export { engineName, writeReport };
