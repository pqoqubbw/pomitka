import { describe, expect, it, onTestFinished, vi } from "vitest";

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

type Joined = {
  wire: Wire;
  session: ReturnType<Hub["open"]>;
  key: string;
  kid: string;
  joined: boolean;
};

const join = (
  hub: Hub,
  origin: string,
  pairing: { key: string; kid: string },
  tabId: string
): Joined => {
  const { key, kid } = pairing;
  const wire: Wire = { sent: [] };
  const session = hub.open(origin, (message) => {
    wire.sent.push(message);
  });

  hub.message(session, { kid, nonce: NONCE, t: "hello" });

  const proof = lastOf(wire);

  const joined = hub.message(session, {
    loadId: "load-1",
    mac: macOf(key, `tab|${String(proof.nonce)}|${NONCE}`),
    t: "auth",
    tabId,
    url: `${origin}/`,
    visible: true,
  });

  return { joined, key, kid, session, wire };
};

const pairTab = (hub: Hub, origin: string, tabId = "tab-1"): Joined => {
  hub.message(
    hub.open(origin, () => {}),
    { nonce: NONCE, t: "hello" }
  );

  const [invite] = hub.invite([origin]);

  return join(
    hub,
    origin,
    { key: invite?.key ?? "", kid: invite?.kid ?? "" },
    tabId
  );
};

const issue = (id: string, key = `k${id}`): Record<string, unknown> => ({
  id,
  key,
  rule: "name",
  selector: `#${id}`,
  tier: "certain",
});

const NOTHING_LEFT = { closed: [], fixed: [], removed: [] };

const NOT_YET: Promise<{ ok: false; reason: string }> = Promise.resolve({
  ok: false,
  reason: "waiting",
});

describe("live hub", () => {
  it("pairs a new tab and answers with its findings, never with its pairing key", async () => {
    const { hub } = hubOf();
    const { session, wire } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("x")],
      seq: 1,
      settled: true,
      t: "state",
      url: `${ORIGIN}/a#/b&pomitka-pair=${"c".repeat(16)}.${"d".repeat(64)}`,
    });

    const answer = await hub.query({ origins: [ORIGIN], timeout: 10 });

    expect([
      lastOf(wire).t,
      answer.ok && answer.counts.certain,
      answer.ok && answer.tab.url,
    ]).toStrictEqual(["ready", 1, `${ORIGIN}/a#/b`]);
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

  it("tells fixed findings from removed ones by the element the tab tracked, and keeps one that came back", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("a"), issue("b"), issue("d"), issue("e")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      issues: [issue("b"), issue("c"), issue("e", "kx")],
      left: { closed: ["ka"], fixed: ["kd"], removed: ["ka", "ke"] },
      protocol: 2,
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect(answer.ok ? answer.diff : null).toStrictEqual({
      added: ["c"],
      closed: ["a"],
      fixed: ["d"],
      removed: ["a"],
      still: ["b", "e"],
    });
  });

  it("splits nothing for a tab that runs an older bridge", async () => {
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
      issues: [issue("b")],
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect(
      answer.ok
        ? [answer.outdated, answer.diff?.fixed, answer.diff?.removed]
        : null
    ).toStrictEqual([true, ["a"], []]);
  });

  it("marks a tab outdated by its protocol, not by a state without element keys", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("a"), issue("b")],
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      issues: [{ ...issue("b"), key: undefined }],
      protocol: 2,
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect(
      answer.ok
        ? [answer.outdated, answer.diff?.fixed, answer.diff?.removed]
        : null
    ).toStrictEqual([undefined, [], ["a"]]);
  });

  it("takes an answer without a new check, and waits for a real check after a rev", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("a"), issue("b")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 3,
      settled: true,
      t: "state",
    });

    hub.message(session, {
      answers: [{ id: "a", rule: "name", value: "fine" }],
      seq: 2,
      t: "answers",
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      answers: [
        { id: "a", rule: "name", value: "fine" },
        { id: "b", rule: "other", value: "bug" },
      ],
      seq: 3,
      t: "answers",
    });

    const answered = await hub.query({ origins: [], timeout: 10 });

    hub.message(session, {
      issues: [{ ...issue("a"), answered: "fine" }],
      left: { closed: [], fixed: ["kb"], removed: [] },
      protocol: 2,
      seq: 4,
      settled: true,
      t: "state",
    });

    const checked = await waiting;

    expect({
      answered: answered.ok
        ? [
            answered.rev,
            answered.counts.certain,
            answered.issues.map((item) => item.answered),
          ]
        : null,
      checked: checked.ok ? [checked.rev, checked.diff] : null,
    }).toStrictEqual({
      answered: [2, 1, ["fine", undefined]],
      checked: [
        3,
        { added: [], closed: [], fixed: ["b"], removed: [], still: ["a"] },
      ],
    });
  });

  it("counts findings a cut earlier check left out as still, not new", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      counts: { certain: 3, improve: 0, review: 0 },
      issues: [issue("a"), issue("b")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
      total: 3,
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      issues: [issue("b"), issue("c")],
      left: { closed: [], fixed: ["ka"], removed: [] },
      protocol: 2,
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect(answer.ok ? [answer.truncated, answer.diff] : null).toStrictEqual([
      undefined,
      {
        added: [],
        closed: [],
        fixed: ["a"],
        partial: true,
        removed: [],
        still: ["b", "c"],
      },
    ]);
  });

  it("says when the tab sent only part of its findings and keeps the rest out of removed", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      counts: { certain: 3, improve: 0, review: 0 },
      issues: [issue("a"), issue("b")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
      total: 3,
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(session, {
      counts: { certain: 3, improve: 0, review: 0 },
      issues: [issue("b"), issue("c")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 2,
      settled: true,
      t: "state",
      total: 3,
    });

    const answer = await waiting;

    expect(
      answer.ok ? [answer.truncated, answer.counts.certain, answer.diff] : null
    ).toStrictEqual([
      { sent: 2, total: 3 },
      3,
      {
        added: [],
        closed: [],
        fixed: [],
        partial: true,
        removed: [],
        still: ["b", "a", "c"],
      },
    ]);
  });

  it("compares --after only on the same route, whatever the query or a trailing slash", async () => {
    const { hub } = hubOf();
    const { session } = pairTab(hub, ORIGIN);
    const steps: [string, string[]][] = [
      [`${ORIGIN}/dashboard?team=1`, ["a", "b"]],
      [`${ORIGIN}/dashboard/?team=2#top`, ["b"]],
      [`${ORIGIN}/login?next=%2Fdashboard`, []],
      [`${ORIGIN}/#/inbox`, ["c"]],
      [`${ORIGIN}/#/settings`, []],
    ];
    const waiting = steps.map(async ([url, ids], index) => {
      const answer = hub.query({ after: index, origins: [], timeout: 1000 });

      hub.message(session, {
        issues: ids.map((id) => issue(id)),
        left: { closed: [], fixed: ["ka"], removed: [] },
        protocol: 2,
        seq: index + 1,
        settled: true,
        t: "state",
        url,
      });

      return await answer;
    });
    const settled = await Promise.all(waiting);
    const answers = settled.map((answer) =>
      answer.ok ? (answer.moved ?? answer.diff?.fixed) : null
    );

    expect(answers.slice(1)).toStrictEqual([
      ["a"],
      {
        from: `${ORIGIN}/dashboard/?team=2#top`,
        to: `${ORIGIN}/login?next=%2Fdashboard`,
      },
      { from: `${ORIGIN}/login?next=%2Fdashboard`, to: `${ORIGIN}/#/inbox` },
      { from: `${ORIGIN}/#/inbox`, to: `${ORIGIN}/#/settings` },
    ]);
  });

  it("waits out a reload the tab announced for a while, and gives up early on one that just dropped", async () => {
    vi.useFakeTimers();

    onTestFinished(() => {
      vi.useRealTimers();
    });

    const { hub } = hubOf();
    const leaving = pairTab(hub, ORIGIN, "leaving");
    const dropped = pairTab(hub, ORIGIN, "dropped");

    for (const { session } of [leaving, dropped]) {
      hub.message(session, {
        issues: [issue("x")],
        left: NOTHING_LEFT,
        protocol: 2,
        seq: 1,
        settled: true,
        t: "state",
      });
    }

    hub.message(leaving.session, { t: "leaving" });
    hub.closed(leaving.session);
    hub.closed(dropped.session);

    const outcomes: Record<string, string> = {};

    const ask = async (tab: string): Promise<void> => {
      const answer = await hub.query({ origins: [], tab, timeout: 10_000 });

      outcomes[tab] = answer.ok ? "found" : answer.reason;
    };

    const asked = [ask("leaving"), ask("dropped")];

    await vi.advanceTimersByTimeAsync(2500);

    const early = { ...outcomes };
    const back = join(
      hub,
      ORIGIN,
      { key: leaving.key, kid: leaving.kid },
      "leaving"
    );

    hub.message(back.session, {
      issues: [issue("y")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
    });

    await Promise.all(asked);

    hub.message(back.session, { t: "leaving" });
    hub.closed(back.session);

    await vi.advanceTimersByTimeAsync(10_000);

    const closed = hub.query({ origins: [], tab: "leaving", timeout: 10_000 });

    await vi.advanceTimersByTimeAsync(0);

    const late = await Promise.race([closed, NOT_YET]);

    expect({
      early,
      late: late.ok ? "found" : late.reason,
      outcomes,
    }).toStrictEqual({
      early: { dropped: "gone" },
      late: "gone",
      outcomes: { dropped: "gone", leaving: "found" },
    });
  });

  it("never answers with a closed tab's findings as if they were current", async () => {
    const { hub } = hubOf();
    const { key, kid, session } = pairTab(hub, ORIGIN);

    hub.message(session, {
      issues: [issue("x")],
      seq: 1,
      settled: true,
      t: "state",
    });

    hub.closed(session);

    const now = await hub.query({ origins: [], timeout: 10 });
    const after = await hub.query({ after: 1, origins: [], timeout: 10 });
    const again = join(hub, ORIGIN, { key, kid }, "tab-1");
    const waiting = hub.query({ origins: [], timeout: 1000 });
    const early = await Promise.race([
      waiting.then(() => "answered"),
      Promise.resolve("waiting"),
    ]);

    hub.message(again.session, {
      issues: [issue("y")],
      seq: 2,
      settled: true,
      t: "state",
    });

    const fresh = await waiting;

    expect({
      after: after.ok ? "found" : after.reason,
      early,
      fresh: fresh.ok ? fresh.issues.map((item) => item.id) : fresh.reason,
      now: now.ok ? "found" : [now.reason, now.rev, now.tab?.id],
    }).toStrictEqual({
      after: "gone",
      early: "waiting",
      fresh: ["y"],
      now: ["gone", 1, "tab-1"],
    });
  });

  it("compares --after with the tab that made that rev, and says when no tab is there", async () => {
    const { hub } = hubOf();
    const { session: first } = pairTab(hub, ORIGIN, "first");
    const { session: second } = pairTab(hub, ORIGIN, "second");
    const empty = await hubOf().hub.query({
      after: 1,
      origins: [],
      timeout: 10,
    });

    hub.message(first, {
      focused: false,
      t: "focus",
      visible: true,
    });

    hub.message(first, {
      issues: [issue("a")],
      left: NOTHING_LEFT,
      protocol: 2,
      seq: 1,
      settled: true,
      t: "state",
    });

    hub.message(second, {
      focused: true,
      t: "focus",
      visible: true,
    });

    hub.message(second, {
      issues: [issue("b")],
      seq: 1,
      settled: true,
      t: "state",
    });

    const waiting = hub.query({ after: 1, origins: [], timeout: 1000 });

    hub.message(second, {
      issues: [issue("c")],
      seq: 2,
      settled: true,
      t: "state",
    });

    hub.message(first, {
      issues: [],
      left: { closed: [], fixed: ["ka"], removed: [] },
      protocol: 2,
      seq: 2,
      settled: true,
      t: "state",
    });

    const answer = await waiting;

    expect({
      answer: answer.ok ? [answer.tab.id, answer.diff?.fixed] : answer.reason,
      empty: empty.ok ? "found" : empty.reason,
    }).toStrictEqual({ answer: ["first", ["a"]], empty: "no_tab" });
  });

  it("refuses a tab id that could not be passed back as --tab", () => {
    const { hub } = hubOf();

    expect([
      pairTab(hub, ORIGIN, "ok-1_A").joined,
      pairTab(hub, ORIGIN, "x; rm -rf ~").joined,
    ]).toStrictEqual([true, false]);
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
