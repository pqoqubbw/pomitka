const writeClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return false;
  }
};

const copyThen = (text: string, onDone: () => void): void => {
  void (async () => {
    if (await writeClipboard(text)) {
      onDone();
    }
  })();
};

export { copyThen, writeClipboard };
