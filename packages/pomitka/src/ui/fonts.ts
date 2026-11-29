import { DOC } from "../core/doc";
import { MONO, SANS } from "./font-data";

const SANS_STACK = "pomitka-sans, system-ui, sans-serif";
const MONO_STACK = "pomitka-mono, ui-monospace, monospace";

const STATE: { loading: Promise<boolean[]> | null } = { loading: null };

const FROM_BASE64: unknown = Reflect.get(Uint8Array, "fromBase64");

const bytesOf = (base64: string): ArrayBuffer => {
  if (typeof FROM_BASE64 === "function") {
    const decoded: unknown = Reflect.apply(FROM_BASE64, Uint8Array, [base64]);

    if (
      decoded instanceof Uint8Array &&
      decoded.buffer instanceof ArrayBuffer
    ) {
      return decoded.buffer;
    }
  }

  const text = atob(base64);
  const bytes = new Uint8Array(text.length);

  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.codePointAt(index) ?? 0;
  }

  return bytes.buffer;
};

const addFace = async (
  family: string,
  data: string,
  weight: string,
  featureSettings = "normal"
): Promise<boolean> => {
  try {
    const face = new FontFace(family, bytesOf(data), {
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
    addFace("pomitka-mono", MONO, "400 500"),
  ]);

  await STATE.loading;
};

export { MONO_STACK, SANS_STACK, loadFonts };
