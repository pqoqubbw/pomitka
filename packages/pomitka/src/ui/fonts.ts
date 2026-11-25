import { DOC } from "../core/doc";
import { MONO, SANS } from "./font-data";

const SANS_STACK = "pomitka-sans, system-ui, sans-serif";
const MONO_STACK = "pomitka-mono, ui-monospace, monospace";

const STATE: { loading: Promise<boolean[]> | null } = { loading: null };

const bytesOf = (base64: string): Uint8Array<ArrayBuffer> => {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);

  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.codePointAt(index) ?? 0;
  }

  return bytes;
};

const addFace = async (
  family: string,
  data: string,
  weight: string,
  featureSettings = "normal"
): Promise<boolean> => {
  try {
    const face = new FontFace(family, bytesOf(data).buffer, {
      featureSettings,
      weight,
    });

    DOC.fonts(document).add(await face.load());

    return true;
  } catch {
    return false;
  }
};

const loadFonts = async (): Promise<void> => {
  if (typeof FontFace === "undefined") {
    return;
  }

  STATE.loading ??= Promise.all([
    addFace("pomitka-sans", SANS, "500 600"),
    addFace("pomitka-tnum", SANS, "500 600", '"tnum"'),
    addFace("pomitka-mono", MONO, "400 500"),
  ]);

  await STATE.loading;
};

export { MONO_STACK, SANS_STACK, loadFonts };
