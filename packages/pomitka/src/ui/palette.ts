type Theme = "light" | "dark";

const PALETTE: readonly (readonly [string, string, string, string, string])[] =
  [
    ["n1", "#fcfcfc", "0.988 0.988 0.988", "#111111", "0.067 0.067 0.067"],
    ["n2", "#f9f9f9", "0.975 0.975 0.975", "#191919", "0.098 0.098 0.098"],
    ["n3", "#efefef", "0.939 0.939 0.939", "#222222", "0.135 0.135 0.135"],
    ["n4", "#e8e8e8", "0.908 0.908 0.908", "#2a2a2a", "0.163 0.163 0.163"],
    ["n5", "#e0e0e0", "0.880 0.880 0.880", "#313131", "0.192 0.192 0.192"],
    ["n6", "#d8d8d8", "0.849 0.849 0.849", "#3a3a3a", "0.228 0.228 0.228"],
    ["n7", "#cecece", "0.807 0.807 0.807", "#484848", "0.283 0.283 0.283"],
    ["n8", "#bbbbbb", "0.732 0.732 0.732", "#606060", "0.375 0.375 0.375"],
    ["n9", "#8d8d8d", "0.553 0.553 0.553", "#6e6e6e", "0.431 0.431 0.431"],
    ["n10", "#838383", "0.512 0.512 0.512", "#7b7b7b", "0.484 0.484 0.484"],
    ["n11", "#646464", "0.392 0.392 0.392", "#b4b4b4", "0.706 0.706 0.706"],
    ["n12", "#202020", "0.125 0.125 0.125", "#eeeeee", "0.933 0.933 0.933"],
    ["c1", "#fffcfc", "0.998 0.989 0.988", "#191110", "0.093 0.068 0.065"],
    ["c2", "#fff7f7", "0.995 0.971 0.968", "#201312", "0.118 0.078 0.073"],
    ["c3", "#feebea", "0.985 0.926 0.918", "#3b1312", "0.213 0.083 0.076"],
    ["c4", "#ffdcd8", "1 0.868 0.852", "#510f12", "0.289 0.082 0.079"],
    ["c5", "#ffcdc9", "0.985 0.814 0.794", "#611719", "0.350 0.113 0.108"],
    ["c6", "#febdb8", "0.956 0.753 0.730", "#732424", "0.416 0.163 0.153"],
    ["c7", "#f5aaa4", "0.916 0.678 0.652", "#8c3433", "0.509 0.227 0.212"],
    ["c8", "#eb8f89", "0.873 0.578 0.549", "#b54544", "0.659 0.300 0.282"],
    ["c9", "#cc2632", "0.737 0.218 0.222", "#cc2632", "0.737 0.218 0.222"],
    ["c10", "#a50c1f", "0.594 0.134 0.149", "#f05656", "0.872 0.380 0.359"],
    ["c11", "#c22630", "0.698 0.211 0.213", "#f45152", "0.886 0.364 0.346"],
    ["c12", "#65181a", "0.362 0.118 0.113", "#ffd2ce", "0.976 0.830 0.812"],
    [
      "certain-solid",
      "#b71827",
      "0.658 0.169 0.179",
      "#b71827",
      "0.658 0.169 0.179",
    ],
    [
      "certain-hover",
      "#a50c1f",
      "0.594 0.134 0.149",
      "#c72631",
      "0.717 0.214 0.217",
    ],
    [
      "orange-3",
      "#ffefd6",
      "0.989 0.939 0.850",
      "#331e0b",
      "0.188 0.121 0.057",
    ],
    [
      "orange-11",
      "#a84000",
      "0.611 0.277 0.102",
      "#ff801f",
      "0.936 0.529 0.235",
    ],
    ["teal-3", "#dcf9f3", "0.885 0.974 0.952", "#092d29", "0.077 0.172 0.159"],
    ["teal-11", "#008c76", "0.133 0.541 0.464", "#00ddbe", "0.369 0.853 0.749"],
    ["teal-12", "#007563", "0.100 0.452 0.389", "#00ddbe", "0.369 0.853 0.749"],
    [
      "teal-solid",
      "#00705e",
      "0.090 0.430 0.370",
      "#00705e",
      "0.090 0.430 0.370",
    ],
    [
      "teal-solid-hover",
      "#005f50",
      "0.075 0.372 0.320",
      "#00806b",
      "0.105 0.490 0.420",
    ],
    ["pass-3", "#edf8ed", "0.938 0.971 0.931", "#152415", "0.096 0.139 0.088"],
    ["pass-11", "#008500", "0.189 0.513 0.129", "#23af32", "0.333 0.678 0.272"],
  ];

const P3_QUERY = "(color-gamut: p3)";

const wideScreen = (): boolean => {
  try {
    return (
      CSS.supports("color", "color(display-p3 0 0 0)") &&
      matchMedia(P3_QUERY).matches
    );
  } catch {
    return false;
  }
};

const block = (theme: Theme, wide: boolean): string =>
  PALETTE.map(([name, lightHex, lightP3, darkHex, darkP3]) => {
    if (wide) {
      return `--${name}:color(display-p3 ${theme === "light" ? lightP3 : darkP3});`;
    }

    return `--${name}:${theme === "light" ? lightHex : darkHex};`;
  }).join("");

const paletteCss = (): string =>
  [
    `.ui{${block("light", false)}}`,
    `.ui[data-theme="dark"]{${block("dark", false)}}`,
    `@supports (color:color(display-p3 0 0 0)){@media ${P3_QUERY}{.ui{${block("light", true)}}.ui[data-theme="dark"]{${block("dark", true)}}}}`,
  ].join("");

const COLORS = new Map(
  PALETTE.map(([name, lightHex, lightP3, darkHex, darkP3]) => [
    name,
    { darkHex, darkP3, lightHex, lightP3 },
  ])
);

const colorOf = (
  name: string,
  theme: Theme,
  wide: boolean,
  alpha = 1
): string => {
  const entry = COLORS.get(name);

  if (entry === undefined) {
    return "transparent";
  }

  const hex = theme === "light" ? entry.lightHex : entry.darkHex;
  const p3 = theme === "light" ? entry.lightP3 : entry.darkP3;

  if (wide) {
    return alpha === 1
      ? `color(display-p3 ${p3})`
      : `color(display-p3 ${p3} / ${alpha})`;
  }

  if (alpha === 1) {
    return hex;
  }

  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16)
  );

  return `rgb(${red} ${green} ${blue} / ${alpha})`;
};

export type { Theme };
export { colorOf, paletteCss, wideScreen };
