import { createHash } from "node:crypto";

type Frame = { opcode: number; payload: Buffer };

type Parsed = { frames: Frame[]; rest: Buffer; error: string | null };

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_PAYLOAD: number = 2 * 1024 * 1024;
const TEXT = 0x1;
const CLOSE = 0x8;
const PING = 0x9;
const PONG = 0xa;
const FIN = 0x80;
const MASKED = 0x80;
const LENGTH_16 = 126;
const LENGTH_64 = 127;
const SHORT_MAX = 125;
const WORD_MAX = 65_535;
const MASK_SIZE = 4;

const acceptOf = (key: string): string =>
  createHash("sha1").update(`${key}${GUID}`).digest("base64");

const encode = (opcode: number, payload: Buffer): Buffer => {
  const { length } = payload;

  if (length <= SHORT_MAX) {
    return Buffer.concat([Buffer.from([FIN | opcode, length]), payload]);
  }

  if (length <= WORD_MAX) {
    const head = Buffer.alloc(4);

    head[0] = FIN | opcode;
    head[1] = LENGTH_16;
    head.writeUInt16BE(length, 2);

    return Buffer.concat([head, payload]);
  }

  const head = Buffer.alloc(10);

  head[0] = FIN | opcode;
  head[1] = LENGTH_64;
  head.writeBigUInt64BE(BigInt(length), 2);

  return Buffer.concat([head, payload]);
};

const textFrame = (text: string): Buffer =>
  encode(TEXT, Buffer.from(text, "utf-8"));

const parseFrames = (input: Buffer): Parsed => {
  const frames: Frame[] = [];
  let offset = 0;

  while (input.length - offset >= 2) {
    const first = input[offset] ?? 0;
    const second = input[offset + 1] ?? 0;

    if ((first & FIN) === 0) {
      return {
        error: "fragmented frames are not supported",
        frames,
        rest: input,
      };
    }

    if ((second & MASKED) === 0) {
      return { error: "client frames must be masked", frames, rest: input };
    }

    let length = second & ~MASKED;
    let cursor = offset + 2;

    if (length === LENGTH_16) {
      if (input.length < cursor + 2) {
        break;
      }

      length = input.readUInt16BE(cursor);
      cursor += 2;
    } else if (length === LENGTH_64) {
      if (input.length < cursor + 8) {
        break;
      }

      const big = input.readBigUInt64BE(cursor);

      if (big > BigInt(MAX_PAYLOAD)) {
        return { error: "frame too large", frames, rest: input };
      }

      length = Number(big);
      cursor += 8;
    }

    if (length > MAX_PAYLOAD) {
      return { error: "frame too large", frames, rest: input };
    }

    if (input.length < cursor + MASK_SIZE + length) {
      break;
    }

    const mask = input.subarray(cursor, cursor + MASK_SIZE);
    const payload = Buffer.from(
      input.subarray(cursor + MASK_SIZE, cursor + MASK_SIZE + length)
    );

    for (let index = 0; index < payload.length; index += 1) {
      payload[index] = (payload[index] ?? 0) ^ (mask[index % MASK_SIZE] ?? 0);
    }

    frames.push({ opcode: first & 0x0f, payload });
    offset = cursor + MASK_SIZE + length;
  }

  return { error: null, frames, rest: input.subarray(offset) };
};

export type { Frame };
export {
  CLOSE,
  MAX_PAYLOAD,
  PING,
  PONG,
  TEXT,
  acceptOf,
  encode,
  parseFrames,
  textFrame,
};
