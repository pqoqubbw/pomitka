import { describe, expect, it } from "vitest";

import { createHub, macOf } from "../src/cli/live/hub";
import type { Hub } from "../src/cli/live/hub";
import type { Key } from "../src/cli/live/keys";

const ORIGIN = "http://localhost:3000";
const NONCE = "a".repeat(32);

type Wire = { sent: unknown[] };

const hubOf = (): { hub: Hub; keys: Map<string, Key> } => {
  const keys = new Map<string, Key>();

  return { hub: createHub(keys, () => {}), keys };
};

const lastOf = (wire: Wire): Record<string, unknown> => {
  const last = wire.sent.at(-1);

  return typeof last === "object" && last !== null
    ? Object.fromEntries(Object.entries(last))
    : {};
};

const pairTab = (
  hub: Hub,
  origin: string,
  tabId = "tab-1"
): {
  wire: Wire;
  session: ReturnType<Hub["open"]>;
  key: string;
  kid: string;
} => {
  const wire: Wire = { sent: [] };
  const session = hub.open(origin, (message) => {
    wire.sent.push(message);
  });

  hub.message(session, { nonce: NONCE, t: "hello" });

  const pair = lastOf(wire);
  const key = String(pair.key);

  hub.message(session, {
    loadId: "load-1",
    mac: macOf(key, `tab|${String(pair.nonce)}|${NONCE}`),
    t: "auth",
    tabId,
    url: `${origin}/`,
    visible: true,
  });

  return { key, kid: String(pair.kid), session, wire };
};

const issue = (id: string): Record<string, unknown> => ({
  id,
  rule: "name",
  tier: "certain",
});

describe("live hub", () => {
  it("pairs a new tab and answers with its findings", async () => {
    const { hub } = hubOf();
    const { session, wire } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("x")],
      seq: 1,
      settled: true,
      t: "state",
    });

    const answer = await hub.query({ origins: [ORIGIN], timeout: 10 });

    expect([lastOf(wire).t, answer.ok && answer.counts.certain]).toStrictEqual([
      "ready",
      1,
    ]);
  });

  it("refuses a key from another origin and a wrong proof", () => {
    const { hub } = hubOf();
    const { kid } = pairTab(hub, ORIGIN);
    const other: Wire = { sent: [] };
    const stranger = hub.open("http://localhost:4000", (message) => {
      other.sent.push(message);
    });
    const wrong: Wire = { sent: [] };
    const liar = hub.open(ORIGIN, (message) => {
      wrong.sent.push(message);
    });

    const reused = hub.message(stranger, { kid, nonce: NONCE, t: "hello" });

    hub.message(liar, { kid, nonce: NONCE, t: "hello" });

    const forged = hub.message(liar, {
      loadId: "l",
      mac: "0".repeat(64),
      t: "auth",
      tabId: "t",
      url: `${ORIGIN}/`,
    });

    expect([reused, lastOf(other).t, lastOf(wrong).t, forged]).toStrictEqual([
      false,
      "unknown",
      "proof",
      false,
    ]);
  });

  it("drops state sent before auth and repeats of one check", async () => {
    const { hub } = hubOf();
    const wire: Wire = { sent: [] };
    const early = hub.open(ORIGIN, (message) => {
      wire.sent.push(message);
    });
    const accepted = hub.message(early, {
      issues: [issue("x")],
      seq: 1,
      settled: true,
      t: "state",
    });
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("x")],
      seq: 4,
      settled: true,
      t: "state",
    });

    hub.message(session, {
      issues: [issue("y")],
      seq: 4,
      settled: true,
      t: "state",
    });

    const answer = await hub.query({ origins: [], timeout: 10 });

    expect([
      accepted,
      answer.ok && answer.rev,
      answer.ok && answer.issues[0]?.id,
    ]).toStrictEqual([false, 1, "x"]);
  });

  it("waits for a newer check and reports the diff", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("a"), issue("b")],
      seq: 1,
      settled: true,
      t: "state",
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      issues: [issue("b"), issue("c")],
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect(answer.ok ? answer.diff : null).toStrictEqual({
      added: ["c"],
      fixed: ["a"],
      still: ["b"],
    });
  });

  it("times out when nothing new arrives", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, { issues: [], seq: 1, settled: true, t: "state" });

    const answer = await hub.query({ after: 1, origins: [], timeout: 20 });

    expect(answer.ok ? "found" : answer.reason).toBe("timeout");
  });

  it("never answers with another project's tab", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, "http://localhost:4000");

    hub.message(session, {
      issues: [issue("x")],
      seq: 1,
      settled: true,
      t: "state",
    });

    const answer = await hub.query({ origins: [ORIGIN], timeout: 10 });

    expect(answer.ok ? "found" : answer.reason).toBe("no_tab");
  });

  it("limits new pairings to a burst per minute", () => {
    const { hub, keys } = hubOf();
    const results = Array.from({ length: 25 }, () =>
      hub.message(
        hub.open(ORIGIN, () => {}),
        { nonce: NONCE, t: "hello" }
      )
    );

    expect([results.filter(Boolean).length, keys.size]).toStrictEqual([20, 20]);
  });

  it("keeps tabs from one origin apart from another and refuses a takeover", async () => {
    const { hub } = hubOf();
    const { session: home } = pairTab(hub, ORIGIN, "same");
    const { session: away } = pairTab(hub, "http://localhost:4000", "same");

    hub.message(home, {
      issues: [issue("home")],
      seq: 1,
      settled: true,
      t: "state",
    });

    hub.message(away, {
      issues: [issue("away")],
      seq: 1,
      settled: true,
      t: "state",
    });

    const wire: Wire = { sent: [] };
    const thief = hub.open(ORIGIN, (message) => {
      wire.sent.push(message);
    });

    hub.message(thief, { nonce: NONCE, t: "hello" });

    const pair = lastOf(wire);
    const taken = hub.message(thief, {
      loadId: "x",
      mac: macOf(String(pair.key), `tab|${String(pair.nonce)}|${NONCE}`),
      t: "auth",
      tabId: "same",
      url: `${ORIGIN}/`,
    });
    const answer = await hub.query({ origins: [ORIGIN], timeout: 10 });

    expect([taken, answer.ok && answer.issues[0]?.id]).toStrictEqual([
      false,
      "home",
    ]);
  });

  it("caps the tabs one origin can open", () => {
    const { hub } = hubOf();
    const { key, kid } = pairTab(hub, ORIGIN, "first");
    const results = Array.from({ length: 40 }, (_, index) => {
      const wire: Wire = { sent: [] };
      const session = hub.open(ORIGIN, (message) => {
        wire.sent.push(message);
      });

      hub.message(session, { kid, nonce: NONCE, t: "hello" });

      const proof = lastOf(wire);

      return hub.message(session, {
        loadId: "l",
        mac: macOf(key, `tab|${String(proof.nonce)}|${NONCE}`),
        t: "auth",
        tabId: `t${index}`,
        url: `${ORIGIN}/`,
      });
    });

    expect(results.filter(Boolean)).toHaveLength(31);
  });
});
