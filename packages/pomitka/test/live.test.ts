import { describe, expect, it } from "vitest";

import { createHub, macOf } from "../src/cli/live/hub";
import type { Hub } from "../src/cli/live/hub";
import type { Key } from "../src/cli/live/keys";
import { uidOfClient, uidOfProc } from "../src/cli/live/peer";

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
  hub.message(
    hub.open(origin, () => {}),
    { nonce: NONCE, t: "hello" }
  );

  const [invite] = hub.invite([origin]);
  const key = invite?.key ?? "";
  const kid = invite?.kid ?? "";
  const wire: Wire = { sent: [] };
  const session = hub.open(origin, (message) => {
    wire.sent.push(message);
  });

  hub.message(session, { kid, nonce: NONCE, t: "hello" });

  const proof = lastOf(wire);

  hub.message(session, {
    loadId: "load-1",
    mac: macOf(key, `tab|${String(proof.nonce)}|${NONCE}`),
    t: "auth",
    tabId,
    url: `${origin}/`,
    visible: true,
  });

  return { key, kid, session, wire };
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

  it("never hands a key to whoever answers, only to the CLI for a tab that asked", () => {
    const { hub, keys } = hubOf();
    const wire: Wire = { sent: [] };
    const knocked = hub.message(
      hub.open(ORIGIN, (message) => {
        wire.sent.push(message);
      }),
      { nonce: NONCE, t: "hello" }
    );
    const before = keys.size;
    const stranger = hub.invite(["http://localhost:4000"]);
    const first = hub.invite([ORIGIN]).map((invite) => invite.origin);
    const again = hub.invite([]);

    hub.message(
      hub.open("https://example.com", () => {}),
      { nonce: NONCE, t: "hello" }
    );

    expect({
      again: again.length,
      before,
      first,
      knocked,
      remote: hub.invite([]).length,
      reply: lastOf(wire).t,
      stranger: stranger.length,
    }).toStrictEqual({
      again: 0,
      before: 0,
      first: [ORIGIN],
      knocked: false,
      remote: 0,
      reply: "unpaired",
      stranger: 0,
    });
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

    const taken = hub.message(thief, {
      loadId: "x",
      mac: macOf("0".repeat(64), `tab|${String(lastOf(wire).nonce)}|${NONCE}`),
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

  it("refuses a proof with characters outside hex without throwing", () => {
    const { hub } = hubOf();
    const wire: Wire = { sent: [] };
    const liar = hub.open(ORIGIN, (message) => {
      wire.sent.push(message);
    });

    hub.message(liar, { nonce: NONCE, t: "hello" });

    const forged = hub.message(liar, {
      loadId: "l",
      mac: "\u00E9".repeat(64),
      t: "auth",
      tabId: "t",
      url: `${ORIGIN}/`,
    });

    expect(forged).toBe(false);
  });
});

describe("live peer", () => {
  const HEADER =
    "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode";

  it("finds the client end of a loopback connection in /proc", () => {
    const text = [
      HEADER,
      "   0: 0100007F:1D21 0100007F:CC34 01 00000000:00000000 00:00000000 00000000   501        0 1 1",
      "   1: 0A00000F:CC34 08080808:01BB 01 00000000:00000000 00:00000000 00000000  1001        0 2 1",
      "   2: 0100007F:CC34 0100007F:0050 01 00000000:00000000 00:00000000 00000000  1002        0 3 1",
      "   3: 0100007F:CC34 0100007F:1D21 01 00000000:00000000 00:00000000 00000000  1000        0 4 1",
    ].join("\n");

    expect(uidOfProc(text, 0xcc_34, 7457)).toBe(1000);
  });

  it("reads loopback ends from /proc/net/tcp6", () => {
    const text = [
      HEADER,
      "   0: 00000000000000000000000001000000:CC34 00000000000000000000000001000000:1D21 01 00000000:00000000 00:00000000 00000000  1000        0 1 1",
    ].join("\n");

    expect([
      uidOfProc(text, 0xcc_34, 7457),
      uidOfProc(text, 0xcc_34, 80),
    ]).toStrictEqual([1000, null]);
  });

  it("ignores a connection with the same port on another address", () => {
    const text = [
      HEADER,
      "   0: 0A00000F:CC34 0100007F:1D21 01 00000000:00000000 00:00000000 00000000  1001        0 1 1",
    ].join("\n");

    expect(uidOfProc(text, 0xcc_34, 7457)).toBeNull();
  });

  it("matches the client end in lsof output", () => {
    const text = [
      "p1",
      "u501",
      "n127.0.0.1:7457->127.0.0.1:52276",
      "p2",
      "u1000",
      "n127.0.0.1:52276->127.0.0.1:80",
      "p3",
      "u1001",
      "n127.0.0.1:52276->127.0.0.1:7457",
    ].join("\n");

    expect(uidOfClient(text, 52_276, "127.0.0.1", 7457)).toBe(1001);
  });
});
