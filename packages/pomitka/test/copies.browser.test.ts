import { afterEach, describe, expect, it, vi } from "vitest";

import { copyOf, joinCopies } from "../src/core/copies";
import { rechecksPending } from "../src/core/later";
import type { Size } from "../src/core/picture";

const SIZE: Size = [320, 80];

const SOON = { interval: 50, timeout: 5000 };

const SLOW = { interval: 100, timeout: 9000 };

const leaves: (() => void)[] = [];

const late = (): string => `${crypto.randomUUID()}-late-striped-png`;

const photoAt = (key: string): { referrer: string; url: string } => ({
  referrer: "",
  url: `${location.protocol}//[::1]:${location.port}/__pomitka/hold/${key}`,
});

const release = async (key: string): Promise<void> => {
  await fetch(`/__pomitka/release/copy-${key}`);
};

const openOf = async (key: string): Promise<string> => {
  const answer = await fetch(`/__pomitka/open/copy-${key}`);

  return await answer.text();
};

const stateOf = (
  photo: { referrer: string; url: string },
  wake?: () => void
): string => {
  const copy = copyOf(photo, SIZE, wake);

  return copy instanceof HTMLImageElement ? "image" : String(copy);
};

describe("copies of photos from another origin", () => {
  afterEach(() => {
    for (const leave of leaves.splice(0)) {
      leave();
    }
  });

  it("stops holding a slow photo, then wakes its text once the photo arrives", async () => {
    leaves.push(joinCopies());

    const key = late();
    const photo = photoAt(key);
    const wake = vi.fn<() => void>();

    expect(stateOf(photo, wake)).toBe("sampling");
    expect(rechecksPending()).toBe(true);

    await expect.poll(rechecksPending, SLOW).toBe(false);

    expect(wake).toHaveBeenCalledOnce();
    expect(stateOf(photo, wake)).toBe("null");

    await release(key);

    await expect.poll(() => wake.mock.calls.length, SOON).toBe(2);

    expect(stateOf(photo)).toBe("image");
  });

  it("ends the download of a photo when the last engine stops", async () => {
    const leave = joinCopies();
    const key = late();

    leaves.push(leave);

    expect(stateOf(photoAt(key))).toBe("sampling");

    await expect.poll(async () => await openOf(key), SOON).toBe("1");

    leave();

    await expect.poll(async () => await openOf(key), SOON).toBe("0");
  });

  it("lets go of every photo when the last engine stops", async () => {
    const leave = joinCopies();
    const other = joinCopies();
    const key = late();
    const photo = photoAt(key);
    const wake = vi.fn<() => void>();

    leaves.push(leave, other);

    expect(stateOf(photo, wake)).toBe("sampling");

    leave();

    expect(rechecksPending()).toBe(true);

    other();

    expect(rechecksPending()).toBe(false);

    await release(key);

    leaves.push(joinCopies());

    await expect.poll(() => stateOf(photo), SOON).toBe("image");

    expect(wake).not.toHaveBeenCalled();
  });
});
