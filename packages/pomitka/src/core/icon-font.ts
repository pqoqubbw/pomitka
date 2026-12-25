const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon|bootstrap-icons|lucide|tabler/iu;

const setInIcons = (style: CSSStyleDeclaration): boolean =>
  ICON_FONT.test(style.fontFamily.split(",", 1)[0] ?? "");

export { setInIcons };
