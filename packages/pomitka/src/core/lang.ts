import type { CardCopy, Tier } from "../types";
import { code, note, replaced } from "./sheet";

const ISO_639_1: ReadonlySet<string> = new Set(
  (
    "aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz " +
    "ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik " +
    "in io is it iu iw ja ji jv jw ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg " +
    "mh mi mk ml mn mo mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro " +
    "ru rw sa sc sd se sg sh si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty " +
    "ug uk ur uz ve vi vo wa wo xh yi yo za zh zu"
  ).split(" ")
);

const ISO_639_2_ALIASES: ReadonlySet<string> = new Set(
  (
    "aar abk afr aka alb amh ara arg arm asm ava ave aym aze bak bam baq bel " +
    "ben bis bod bos bre bul bur cat ces cha che chi chu chv cor cos cre cym " +
    "cze dan deu div dut dzo ell eng epo est eus ewe fao fas fij fin fra fre " +
    "fry ful geo ger gla gle glg glv gre grn guj hat hau hbs heb her hin hmo " +
    "hrv hun hye ibo ice ido iii iku ile ina ind ipk isl ita jav jpn kal kan " +
    "kas kat kau kaz khm kik kin kir kom kon kor kua kur lao lat lav lim lin " +
    "lit ltz lub lug mac mah mal mao mar may mkd mlg mlt mon mri msa mya nau " +
    "nav nbl nde ndo nep nld nno nob nor nya oci oji ori orm oss pan per pli " +
    "pol por pus que roh ron rum run rus sag san sin slk slo slv sme smo sna " +
    "snd som sot spa sqi srd srp ssw sun swa swe tah tam tat tel tgk tgl tha " +
    "tib tir ton tsn tso tuk tur twi uig ukr urd uzb ven vie vol wel wln wol " +
    "xho yid yor zha zho zul"
  ).split(" ")
);

const REGISTERED_THREE =
  "//39/u//v9v7//769x88V2+Xc/j///9wvwP//88FhXLp//1/////d//////////j6f///028Cnq+" +
  "/////v/3/////98r9PHwXeefFAcg3+2fP8kh+L/u////////f/////9//f////d/////////57//" +
  "////7/////+//////9////P/+3/////+///7///3///9////f9/////+///f///f+////v//////" +
  "93+//dWtf0D/nMFDLAglQQBQRACAu//yn7RCRdabNIj3e+cXV1V9Dhw3f/Pvn/9dOGUIABC8/7//" +
  "//9/Nz7Hx9//AYEAsAWAACAAAANAAACSIdD/ff/e/l4EAAJkjRnB33siAAAA323eJuXZ8/7//c+f" +
  "FEEMhgDRAPDHZ1/WmV637e8DAAIAAADAd9pXkm0BLtZ79P9/fwAAAAEMVgMAALAUJ1EWCgABAAAQ" +
  "EUkAAGAQAAAAEAAARAQAEIAFGAAABQCAKAQAAFDVLRBkNSRT9dW/4s0DAIAAQAAAAAAABBc5Ad1X" +
  "mSGYpwgAAUCCAAAABAAAAAIBQABEAACw/qs5AAIAAAAEAAAAAAAgAEAEAAAAAgAAABCDqAUAAAAA" +
  "BCAEpggEAAiBUAAACDGGQAAAAABAAAP1AxAIBAAAAOA7sxMAgAARAAAAAAAAAAAAAAAA///////f" +
  "z4OiwP/fJ+8f5QMQILLFpkUlmwPf+d8D1EiQAQ6B45NU2zjzf/9t+f//fwQIAAEhEjxf/Q+FT0RA" +
  "AAT//f/W6Bv0N6MNAAAge3kCB4QA8P9//gAYBIEAAACAEJQcAQAAAAAAEEAABAi0/qUMQAAAkSQE" +
  "bABg8P/7f/YYBZ/fbgMAEQAAAEAFtbaCKAQABFHi//0/BQkIBUAAAAAAEAAADAAAAAChAmznSBSI" +
  "IMBHgAcAAADMUEAkhUeEQCAQACACUIgRANns7lA3HRFpDlnrMwgAIAVAEAAAAFBElknWXaeDR5f7" +
  "ABAACACAAEBFAAECAAFAgABGCPjr9znEnRYAAAwEASAg3aIBAAAAEkQAAAQQ8J2VEwSAAAHQFkAA" +
  "EPCQYkzSAgFKAEYEAAgCACDAAIAGAAgAAAAA8NjvFQIIAAABAAAAABABABAAAAD/1+P9//////9/" +
  "///+////////////3//7///b/f////7//////////////f/f/9z///////////77//////////7/" +
  "/f/////////v/////////////3v93d//vJgFLP8H8P//fwAIAMN9HwbmcvD/fH9EIjCfex79/1fy" +
  "/z//8h6V9///R4ABAgAgQFWfit/5bhGHUdDz/3dAAwXRWFwAQAAQBAIAIAqAe7f9/v7////////v" +
  "////f/////////////f//99///9/////7/+9///7////33/9//f///f////7/+///////3/f/7/v" +
  "9////////////v//f////////P/9f///n77//v9/938CggT/////1+////f/4p7n//f/Vv3N////" +
  "///v//3/fQ+nUQbEl9Bdr6b//f9jXVv///8/IBQAV1HCZfVN4v//30KFxQUAIgB0aRAIBUEAAQYA" +
  "AAAAAFFgBQQBAAAGESAAGAGS8f1nawaVBlft+02de4MEYkAAFUIAAABUg/lfEI7JRt/3EzEAIAAA" +
  "AJAAAAAAAAoQAAFAAPDf/b99vs//v0IUhGGw/116BAIASS0UJ//t8b/vPwAAAsfgHvy7//379/33" +
  "///89e1H9H8QAQHEf//33flfBYbv9Xe9PQAAAENxQgBAAAABQxkkCAD/////////////////////" +
  "/////////////////////////////////////////////////////////////////++951fuE10J" +
  "wUAh+hcBgAAAAADw/v+/ACMAIAAACAAAMLXjEAAAABEkFgABAjCDowFQAAGDEUgAAADw3///EqoQ" +
  "f9hSAIAgAAAAAEAUAgI9QBBCEGFfnDEAAAABXAIgAAABAEIBIAAAv9//////P9/ez73/r///f0tA" +
  "EPH97/33///73/9v8Xvxf/9//+7377//2//f//1+v1f/b4F2n9z3/f////v+/19XX+9fUBhi/v+f" +
  "FZ8VD33GfaGS9fd+///////93f///fZf/z9AmAL/4//z9v7f/99/0D4Ve7z/vv//9///93////7f" +
  "99f97y+Av8X/////n//////9v99/Rh93//jbXc99Frnqe6AeIAAwAgQkSAQAAEDUBgQAAAQABAAw" +
  "CQZQAAgAAAAkAAQAENxY100PVE/xFmTVSgpAAgBAAAgAAADc/+sfWEhBJKAEADASQCIAEAAAAAAA" +
  "AAEAAACAEBC/b5MAAQAAAAAAAADAgC0AAAAAAAAKAAAAwIbCAgABAAH/GAIAEvD/eT8AJQAAAAoA" +
  "AAAAAABAABADACkgAAABAACDAAAAAAEAAAAAAAAAAAAAAAD////Pfr4REAAAkgFGzfFeAAEAMBQE" +
  "VRABBPY/egUEALCAIFV1l33fccx41UP1V2cUAQAAAAAALPfbH1Rgg2gFEIs4ugEAADAAJEQAABAD" +
  "MQIBAADw9f/X17xw1nh6FVAFpITpQQAAAGs5UnRA6DCQapIAAAL/7/9/hVP07///8t3HTPVC/P//" +
  "HwCAwFbMFp/7N33v/72krwFEGAFdTkoIUCgw4IAQICQA////b/4BBogqQBYBARUrPgEAABCQaUUC" +
  "AgHhv78DAAAQ3KfRVJ5E3/2PZrNVINTD2DA9gAAAAEz0EcWEb1AAIlB/v9sHACAQhLJFEAZEAAAS" +
  "AhEA8P/9fwUCFokAAAAIABAMAwAAAACDMAIohAAzwCMkAAAAy+Q6RshU8f//fxYBAYRQB/z//w8B" +
  "AEAQOAEBHBJA4XYWCAMQAAAAAQAAAAAAIiQKQIAAAA==";

const TAG = /^(?<primary>[a-z]{2,3})(?:-[a-z0-9]{1,8})*$/iu;

const PRIVATE_USE = /^x(?:-[a-z0-9]{1,8})+$/iu;

const LETTER_A = 97;
const LETTERS = 26;
const BITS_PER_BYTE = 8;

const registry: { bits: Uint8Array | null } = { bits: null };

const registeredBits = (): Uint8Array => {
  if (registry.bits) {
    return registry.bits;
  }

  const raw = atob(REGISTERED_THREE);
  const bits = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    bits[index] = raw.codePointAt(index) ?? 0;
  }

  registry.bits = bits;

  return bits;
};

const isRegisteredThree = (subtag: string): boolean => {
  const index =
    ((subtag.codePointAt(0) ?? 0) - LETTER_A) * LETTERS * LETTERS +
    ((subtag.codePointAt(1) ?? 0) - LETTER_A) * LETTERS +
    ((subtag.codePointAt(2) ?? 0) - LETTER_A);
  const byte = registeredBits()[Math.floor(index / BITS_PER_BYTE)] ?? 0;

  return Math.floor(byte / 2 ** (index % BITS_PER_BYTE)) % 2 === 1;
};

const LANGUAGES =
  "ar ara arabic,bg bul bulgarian,bn ben bengali,ca cat catalan,cs ces cze czech," +
  "cy cym wel welsh,da dan danish,de deu ger german,el ell gre greek,en eng english," +
  "es spa spanish,et est estonian,eu eus baq basque,fa fas per persian,fi fin finnish," +
  "fr fra fre french,ga gle irish,he heb hebrew,hi hin hindi,hr hrv croatian," +
  "hu hun hungarian,hy hye arm armenian,id ind indonesian,is isl ice icelandic," +
  "it ita italian,ja jpn japanese,ka kat geo georgian,kk kaz kazakh,ko kor korean," +
  "lt lit lithuanian,lv lav latvian,mk mkd mac macedonian,ms msa may malay," +
  "nl nld dut dutch,no nor norwegian,pl pol polish,pt por portuguese,ro ron rum romanian," +
  "ru rus russian,sk slk slo slovak,sl slv slovenian,sq sqi alb albanian,sr srp serbian," +
  "sv swe swedish,sw swa swahili,ta tam tamil,th tha thai,tr tur turkish," +
  "uk ukr ukrainian,ur urd urdu,vi vie vietnamese,zh zho chi chinese";

const CODES: ReadonlyMap<string, readonly [string, "code" | "name"]> = new Map(
  LANGUAGES.split(",").flatMap((entry) => {
    const [subtag = "", ...rest] = entry.split(" ");
    const name = rest.at(-1) ?? "";

    return rest.map((word): [string, readonly [string, "code" | "name"]] => [
      word,
      [subtag, word === name ? "name" : "code"],
    ]);
  })
);

const PRIMARY = /^(?<primary>[a-z]+)(?<rest>(?:-[a-z0-9]+)*)$/iu;

type LangValidity = "valid" | "invalid" | "unknown";

const langValidity = (value: string): LangValidity => {
  const tag = value.trim();

  if (PRIVATE_USE.test(tag)) {
    return "valid";
  }

  const primary = TAG.exec(tag)?.groups?.primary?.toLowerCase();

  if (primary === undefined) {
    return "invalid";
  }

  if (primary.length === 2) {
    return ISO_639_1.has(primary) ? "valid" : "invalid";
  }

  if (isRegisteredThree(primary)) {
    return "valid";
  }

  return ISO_639_2_ALIASES.has(primary) ? "invalid" : "unknown";
};

const suggestionOf = (
  value: string
): readonly [string, "code" | "name"] | null => {
  const groups = PRIMARY.exec(value.trim())?.groups;
  const known = CODES.get(groups?.primary?.toLowerCase() ?? "");

  return known === undefined
    ? null
    : [`${known[0]}${groups?.rest ?? ""}`, known[1]];
};

const invalidLangCard = (tier: Tier, value: string): CardCopy => {
  const found = `lang="${value}"`;

  if (tier !== "certain") {
    return {
      line: "Not in the language registry yet",
      sheet: [code("", found), note("fine if newly registered")],
    };
  }

  const suggestion = suggestionOf(value);

  if (suggestion === null) {
    return {
      line: "Not a valid language code",
      sheet: [code("-", found), note("use a code like en or fr")],
    };
  }

  return {
    line:
      suggestion[1] === "name"
        ? "Swapped the name for its code"
        : "Swapped for the two-letter code",
    sheet: replaced(found, `lang="${suggestion[0]}"`),
  };
};

export { invalidLangCard, langValidity };
