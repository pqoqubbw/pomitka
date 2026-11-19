const ownOf = <T extends object>(value: T | undefined): Partial<T> => {
  const copy: Partial<T> = {};

  Object.setPrototypeOf(copy, null);

  if (value === undefined || value === null) {
    return copy;
  }

  for (const key of Object.keys(value)) {
    Reflect.set(copy, key, Reflect.get(value, key));
  }

  return copy;
};

export { ownOf };
