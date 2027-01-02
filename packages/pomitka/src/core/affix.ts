const hasPrefix = (text: string, prefix: string): boolean =>
  text.lastIndexOf(prefix, 0) === 0;

const hasSuffix = (text: string, suffix: string): boolean => {
  const at = text.length - suffix.length;

  return at >= 0 && text.indexOf(suffix, at) === at;
};

export { hasPrefix, hasSuffix };
