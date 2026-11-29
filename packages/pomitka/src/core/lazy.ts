const lazy = <T>(make: () => T): (() => T) => {
  let value: T | undefined;

  return () => {
    value ??= make();

    return value;
  };
};

export { lazy };
