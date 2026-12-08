export type SplitRef = {
  path: string;
  suffix: string;
};

export function splitSuffix(value: string): SplitRef {
  const i = value.search(/[?#]/);
  if (i === -1) return { path: value, suffix: "" };
  return { path: value.slice(0, i), suffix: value.slice(i) };
}
