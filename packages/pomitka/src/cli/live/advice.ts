import type { Failure } from "../failure";
import type { Invite } from "./hub";
import type { Diagnosis } from "./reach";
import { isMissing, otherTabs } from "./view";

type Advice = {
  answer: unknown;
  diagnosis: Diagnosis;
  invites: readonly Invite[];
  origins: readonly string[];
  paired: readonly string[];
  port: number;
  runner: string;
  started: boolean;
  urls: readonly string[];
};

const KEY_NOTE =
  "the link carries a key only their tabs see; after that, pomitka finds the tab by itself";

const NOT_CHECK =
  "don't use check for this: it opens a fresh signed-out page, not their tab";

const stopLine = (ask: string, again: string): string =>
  `stop here and ask the user to ${ask}, then run ${again} again. ${NOT_CHECK}`;

const CLICK = "click into the app's tab";

const pageOf = (origin: string, urls: readonly string[]): string => {
  for (const url of urls) {
    try {
      const parsed = new URL(url);

      if (parsed.origin === origin) {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      continue;
    }
  }

  return "/";
};

const linkOf = (invite: Invite, urls: readonly string[]): string =>
  `${invite.origin}${invite.path ?? pageOf(invite.origin, urls)}#pomitka-pair=${invite.kid}.${invite.key}`;

const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const extras = (advice: Advice): string[] => {
  const { diagnosis, port } = advice;

  return [
    ...(advice.started
      ? [
          "the live service just started, so a tab opened before it connects only once the user clicks into it",
        ]
      : []),
    ...(diagnosis.https
      ? [
          `safari keeps an https page from reaching ws://127.0.0.1:${port}; there, use another browser, or pomitka() from pomitka/vite in a vite app`,
        ]
      : []),
    ...(diagnosis.container
      ? [
          `this runs in a container, but the tab connects to port ${port} on the computer the browser runs on: forward that port, or run ${advice.runner} pomitka now there`,
        ]
      : []),
  ];
};

const reachLines = (advice: Advice, invites: readonly Invite[]): string[] => {
  const { origins, paired } = advice;
  const [origin] = origins;
  const again = `${advice.runner} pomitka now`;

  if (paired.length > 0) {
    return [
      `tell the user: click into the app's tab on ${paired.join(" or ")} once, then run ${again} again. if it still doesn't connect, reload the tab`,
    ];
  }

  if (advice.diagnosis.relay) {
    return [
      `tell the user: click into the app's tab once, or reload it, then run ${again} again. the vite dev server connects it`,
    ];
  }

  if (origin === undefined) {
    return [
      `tell the user: open the app in a browser with <Pomitka /> or start() mounted, or click into its tab once. then run ${again} again`,
    ];
  }

  const linked = invites.map(
    (invite) =>
      `tell the user: open ${linkOf(invite, advice.urls)} once. it opens ${invite.path ?? pageOf(invite.origin, advice.urls)} and connects the tab for good, so they can go back to their page after it. then run ${again} again`
  );

  return linked.length === 0
    ? [
        `tell the user: click into the app's tab once, then run ${again} again. the tab then asks to connect, and the next now prints a link for the page they are on`,
      ]
    : [
        ...linked,
        "if they would rather not leave the page they are on, a click into its tab instead makes the next now print a link for that page",
      ];
};

const generic = (advice: Advice): Failure => {
  const missing = isMissing(advice.answer) ? advice.answer : null;
  const foreign = missing?.foreign ?? [];

  if (foreign.length > 0) {
    return {
      cause: "no_tab",
      details: [
        `the tab on ${foreign.map((tab) => tab.url).join(", ")} belongs to another project folder, served by another dev server`,
        `run ${advice.runner} pomitka now in that folder, or start this project's dev server and open its page`,
        NOT_CHECK,
      ],
      headline: "can't find a browser tab of this project.",
      next: `${advice.runner} pomitka now`,
      reason: "action_required",
    };
  }

  const again = `${advice.runner} pomitka now`;
  const linked = advice.invites.length > 0 && advice.paired.length === 0;
  const ask = linked ? "open the link below once" : CLICK;

  return {
    cause: "no_tab",
    details: [
      stopLine(ask, again),
      ...otherTabs(advice.answer, advice.origins),
      ...reachLines(advice, advice.invites),
      ...extras(advice),
    ],
    headline: "can't find a browser tab running pomitka.",
    ask: linked
      ? `open the link above once, then tell me. it opens ${advice.invites[0]?.path ?? pageOf(advice.invites[0]?.origin ?? "", advice.urls)} and keeps the tab connected, so you can go back to your page afterwards`
      : `${CLICK} once${advice.paired.length > 0 ? ", or reload it" : ""}, then tell me`,
    next: again,
    reason: "action_required",
  };
};

const adviceOf = (given: Advice): Failure => {
  const advice = given.diagnosis.relay
    ? {
        ...given,
        invites: given.invites.filter((invite) => invite.asked),
      }
    : given;
  const { diagnosis, invites, port, runner } = advice;
  const links = invites.map((invite) => linkOf(invite, advice.urls));
  const again = `${runner} pomitka now`;

  if (invites.some((invite) => invite.asked)) {
    return {
      cause: "unpaired",
      details: [
        stopLine(
          "open the link below once, in the browser where the app runs",
          again
        ),
        ...links.map(
          (link) =>
            `tell the user: open ${link} once, in the browser where the app runs. then run ${again} again`
        ),
        KEY_NOTE,
      ],
      headline: "this app isn't connected to pomitka yet.",
      ask: "open the link above once, in the browser where the app runs, then tell me",
      next: again,
      reason: "action_required",
    };
  }

  const missing = isMissing(advice.answer) ? advice.answer : null;

  if (missing?.busy === true) {
    return {
      cause: "no_tab",
      details: [
        stopLine("show the app's tab", again),
        "a tab of this project is connected, but it did not finish a check in time",
        `tell the user: show the tab; a tab in the background may wait until it is shown. then run ${again} again`,
      ],
      ask: "show the app's tab, then tell me",
      headline: "can't read the tab yet.",
      next: again,
      reason: "action_required",
    };
  }

  const relayed = new Set(missing?.relayed);
  const { blocker } = diagnosis;
  const then = reachLines(advice, invites);

  if (blocker?.kind === "host") {
    const [link] = links;

    return {
      cause: "host",
      details: [
        "pomitka connects only tabs on localhost, 127.0.0.1 or a name under .localhost",
        blocker.local === null
          ? "tell the user: open the app on localhost or on a name under .localhost, like app.localhost"
          : `tell the user: if the dev server runs on this computer, open ${link ?? blocker.local} instead`,
        ...(link === undefined ? [] : [KEY_NOTE]),
      ],
      headline: `can't read a tab on ${hostOf(blocker.url)}.`,
      next: again,
      reason: "action_required",
    };
  }

  if (blocker?.kind === "down") {
    return {
      cause: "server_down",
      details: [
        "nothing answers there; start the dev server and open the app in the browser",
        ...then,
      ],
      headline: `can't reach the dev server at ${blocker.url}.`,
      next: again,
      reason: "action_required",
    };
  }

  if (
    blocker?.kind === "csp" &&
    !diagnosis.relay &&
    !relayed.has(new URL(blocker.url).origin)
  ) {
    return {
      cause: "csp",
      details: [
        `connect-src in ${blocker.where === "header" ? "the content-security-policy header" : "a content-security-policy meta tag"} of ${blocker.url} does not allow ws://127.0.0.1:${port}`,
        `add ws://127.0.0.1:${port} to connect-src while you develop, or in a vite app add pomitka() from pomitka/vite, which talks through the dev server`,
        ...then,
      ],
      headline:
        "can't connect the tab: the app's content security policy blocks pomitka.",
      next: again,
      reason: "action_required",
    };
  }

  return generic(advice);
};

export { adviceOf };
