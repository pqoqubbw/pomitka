type Signal =
  | "status"
  | "login_path"
  | "identity_host"
  | "return_param"
  | "login_form";

type Form = "password" | "providers" | "identifier";

type Landing = "same" | "moved" | "redirected";

type Nearby = "possible" | "present";

type SignIn = {
  requested: string;
  final: string;
  signals: Signal[];
  form?: Form;
};

type FormFacts = {
  passwords: number;
  fresh: boolean;
  providers: number;
  identifiers: number;
  fields: number;
  wording: boolean;
  strong: boolean;
  signup: boolean;
  content: boolean;
  modal: boolean;
  article: boolean;
  banner: boolean;
  controls: number;
  words: number;
};

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

const LOGIN_PATH =
  /(?:^|\/)(?:log-?in|sign-?in|sign_in|auth|authorize|oauth2?|sso|saml|cas|session\/new|sessions\/new)(?:[/.]|$)/iu;

const LOCALE = /^[a-z]{2,3}(?:[-_](?:[a-z]{2}|\d{3}|[a-z]{4}))?$/iu;

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const HASH_ROUTE = /^#!?\//u;

const PAGE_SUFFIX = /(?:\/index)?\.html?$/iu;

const JWT = /^[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}$/u;
const PADDED = /^[\w+/-]{8,}={1,2}$/u;
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;
const HEX = /^[\da-f]{16,}$/iu;
const SEPARATOR = /[-_.~\s]/u;
const ESCAPED = /%[\da-f]{2}/giu;
const PREFIXED = /^[a-z]{2,5}_\w{20,}$/u;
const SHOUTED = /^[A-Z\d]{20,}$/u;
const LOWER_DIGITS = /^[a-z\d]{16,}$/u;
const DIGIT = /\d/gu;
const CAMEL = /[a-z][A-Z]/gu;
const DIGIT_RUN = /\d+/gu;
const ADDED_LOCALE = /^[a-z]{2}(?:-[a-z]{2})?$/iu;

const MIXED_MIN = 12;
const MIXED_RUNS = 2;
const RUN_MIN = 16;
const DIGIT_SHARE = 0.3;
const CASE_FLIPS = 5;
const ESCAPES_MIN = 3;

const MAX_CONTROLS = 6;
const MAX_WORDS = 80;
const MAX_FIELDS = 3;
const MAX_ID_FIELDS = 2;
const MAX_ID_CONTROLS = 3;
const MAX_ID_WORDS = 40;

const shownIn = (el: Element): boolean =>
  el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
  el.closest("[hidden],[inert],[aria-hidden=true]") === null;

const labelOf = (el: Element): string => {
  const text =
    el instanceof HTMLInputElement ? el.value : (el.textContent ?? "");

  return (
    text.trim() === "" ? (el.getAttribute("aria-label") ?? "") : text
  ).trim();
};

const regionIn = (
  anchors: readonly Element[],
  body: Element,
  boxes: string,
  actions: string
): Element => {
  const common = (a: Element, b: Element): Element => {
    let node: Element | null = a;

    while (node !== null && !node.contains(b)) {
      node = node.parentElement;
    }

    return node ?? body;
  };

  let region = anchors[0] ?? body;

  for (const anchor of anchors) {
    region = common(region, anchor);
  }

  while (
    region !== body &&
    region.parentElement !== null &&
    !region.matches(boxes) &&
    !region.matches(actions) &&
    region.querySelector(actions) === null
  ) {
    region = region.parentElement;
  }

  return region;
};

const contentIn = (
  region: Element,
  visible: (el: Element) => boolean,
  label: (el: Element) => string,
  ignored: readonly RegExp[]
): boolean => {
  const PROSE = 20;
  const SHORT = 3;
  const BLOCKS = "h1,h2,h3,h4,p,li,blockquote,figure,pre";
  const WORDS = /[\p{L}\p{N}]+/gu;
  const count = (text: string): number => text.match(WORDS)?.length ?? 0;
  const quotes = [...document.querySelectorAll("blockquote,figure")].filter(
    (el) =>
      visible(el) &&
      (el.parentElement?.closest("blockquote,figure") ?? null) === null
  );
  const [quote] = quotes.length === 1 ? quotes : [];
  const blocks = [...document.querySelectorAll(BLOCKS)].filter(
    (el) => visible(el) && quote?.contains(el) !== true
  );
  const site = (
    document
      .querySelector("meta[property='og:site_name']")
      ?.getAttribute("content") ?? ""
  )
    .toLowerCase()
    .replaceAll(/\s+/gu, " ")
    .trim();

  const beside = (column: Element): boolean => {
    const a = column.getBoundingClientRect();

    return [...(column.parentElement?.children ?? [])].some((kid) => {
      const b = kid.getBoundingClientRect();

      return (
        kid !== column &&
        kid.contains(region) &&
        a.top < b.bottom &&
        b.top < a.bottom &&
        (a.right <= b.left || b.right <= a.left)
      );
    });
  };

  const brand = (el: Element, text: string): boolean => {
    const column = el.parentElement;

    return (
      (site !== "" && site === text.toLowerCase().replaceAll(/\s+/gu, " ")) ||
      (count(text) <= SHORT &&
        column !== null &&
        !column.contains(region) &&
        blocks.every((other) => other === el || !column.contains(other)) &&
        beside(column))
    );
  };

  return blocks.some((el) => {
    const text = label(el);

    if (!/^h\d$/iu.test(el.tagName)) {
      return count(text) >= PROSE;
    }

    return (
      text !== "" &&
      ignored.every((pattern) => !pattern.test(text)) &&
      !brand(el, text)
    );
  });
};

const formFacts = (
  shown: (el: Element) => boolean,
  label: (el: Element) => string,
  regionOf: typeof regionIn,
  contentOf: typeof contentIn
): FormFacts | null => {
  const SIGN_IN =
    /\b(?:sign|log)[\s-]?(?:in|on)\b|\blogin\b|\bwelcome back\b|\banmelden\b|\bse connecter\b|\bconnexion\b|\biniciar sesi[oó]n\b|\baccedi\b|\binloggen\b|\bzaloguj\b|(?<!\p{L})(?:войти|вход)(?!\p{L})/iu;
  const SIGN_UP =
    /\b(?:sign[\s-]?up|create|register|join|get started|subscribe)\b|(?<!\p{L})регистрац/iu;
  const PROVIDER =
    /\b(?:google|github|gitlab|bitbucket|apple|microsoft|azure|facebook|twitter|discord|slack|linkedin|okta|auth0|sso|saml|passkey)\b/iu;
  const VERB = /\b(?:continue|sign|log|with)\b/iu;
  const WORD = /[\p{L}\p{N}]+/gu;
  const CHROME =
    "header,nav,footer,aside,dialog,[role=banner],[role=navigation],[role=contentinfo],[role=complementary],[role=dialog]";
  const BANNER = "header,nav,[role=banner],[role=navigation]";
  const MODAL = "dialog,[role=dialog],[role=alertdialog],[aria-modal=true]";
  const BOXES = "form,fieldset,dialog,[role=dialog],[role=alertdialog]";
  const ACTIONS =
    "button,a[href],input[type=submit],input[type=button],[role=button],[role=link]";
  const SUBMITS =
    "button:not([type=button]):not([type=reset]),input[type=submit]";
  const FIELDS =
    "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]),select,textarea";
  const IDENTIFIERS =
    "input[type=email],input[autocomplete~=username],input[autocomplete~=email],input[name*=email i]";
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
  const body = document.body as HTMLElement | null;

  if (body === null) {
    return null;
  }

  const present = (el: Element): boolean => {
    const rect = el.getBoundingClientRect();

    return (
      shown(el) &&
      rect.right > 0 &&
      rect.left < innerWidth &&
      rect.bottom + scrollY > 0
    );
  };

  const passwords = [
    ...document.querySelectorAll("input[type=password]"),
  ].filter((el) => present(el));
  const actions = [...document.querySelectorAll(ACTIONS)].filter((el) =>
    shown(el)
  );
  const providers = actions.filter((el) => {
    const text = label(el);

    return present(el) && PROVIDER.test(text) && VERB.test(text);
  });
  const identifiers =
    passwords.length === 0 && providers.length === 0
      ? [...document.querySelectorAll(IDENTIFIERS)].filter(
          (el) => present(el) && el.closest("form") !== null
        )
      : [];
  const anchors = [...passwords, ...providers, ...identifiers].map(
    (el) => el.closest(BOXES) ?? el
  );
  const region = regionOf(anchors, body, BOXES, ACTIONS);

  if (region === body || region === document.documentElement) {
    return null;
  }

  const inRegion = (el: Element): boolean => region.contains(el);
  const titles = [...document.querySelectorAll("h1")].filter(
    (el) => shown(el) && el.closest(BANNER) === null
  );
  const ownHeadings = [...region.querySelectorAll("h1,h2,h3,legend")]
    .filter((el) => shown(el))
    .map((el) => label(el));
  const submits = [
    ...(region.matches(SUBMITS) ? [region] : []),
    ...region.querySelectorAll(SUBMITS),
  ]
    .filter((el) => shown(el))
    .map((el) => label(el));
  const named = [
    ...titles.map((el) => label(el)),
    ...submits,
    ...providers.map((el) => label(el)),
  ];
  const outside = (el: Element): boolean =>
    !inRegion(el) && el.closest(CHROME) === null;
  const controls = [
    ...actions,
    ...[...document.querySelectorAll(FIELDS)].filter((el) => shown(el)),
  ].filter((el) => outside(el) && !providers.includes(el)).length;
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let words = 0;

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const parent = node.parentElement;

    if (
      parent !== null &&
      !SKIP.has(parent.tagName) &&
      outside(parent) &&
      shown(parent)
    ) {
      words += (node.textContent ?? "").match(WORD)?.length ?? 0;
    }
  }

  return {
    banner: region.closest(BANNER) !== null,
    content: contentOf(region, (el) => outside(el) && shown(el), label, [
      SIGN_IN,
      SIGN_UP,
    ]),
    controls,
    fields: [...region.querySelectorAll(FIELDS)].filter((el) => shown(el))
      .length,
    fresh: passwords.some(
      (el) =>
        el instanceof HTMLInputElement && el.autocomplete === "new-password"
    ),
    identifiers: identifiers.length,
    article: [...document.querySelectorAll("article")].some(
      (el) => outside(el) && shown(el)
    ),
    modal: region.closest(MODAL) !== null,
    passwords: passwords.length,
    providers: providers.length,
    signup: [...titles.map((el) => label(el)), ...ownHeadings, ...submits].some(
      (text) => SIGN_UP.test(text)
    ),
    strong: named.some((text) => SIGN_IN.test(text)),
    wording: [document.title, ...named].some((text) => SIGN_IN.test(text)),
    words,
  };
};

type Source = (...args: never[]) => unknown;

const callOf = (fn: Source, args: readonly Source[]): string =>
  `(${String(fn)})(${args.map(String).join(",")})`;

const FORM_PROBE: string = callOf(formFacts, [
  shownIn,
  labelOf,
  regionIn,
  contentIn,
]);

const LANG_PROBE = "document.documentElement.lang";

const RETURN_PARAMS = new Set([
  "next",
  "returnto",
  "return_to",
  "returnurl",
  "return_url",
  "redirect",
  "redirect_to",
  "redirectto",
  "redirect_uri",
  "redirecturl",
  "callbackurl",
  "callback_url",
  "continue",
  "destination",
  "goto",
]);

const IDENTITY_HOSTS = [
  /(?:^|\.)accounts\.google\.com$/u,
  /(?:^|\.)login\.microsoftonline\.com$/u,
  /(?:^|\.)login\.live\.com$/u,
  /(?:^|\.)appleid\.apple\.com$/u,
  /\.auth0\.com$/u,
  /\.okta\.com$/u,
  /\.oktapreview\.com$/u,
  /\.onelogin\.com$/u,
  /\.clerk\.accounts\.dev$/u,
  /\.amazoncognito\.com$/u,
  /\.cloudflareaccess\.com$/u,
  /\.kinde\.com$/u,
  /\.workos\.com$/u,
  /\.authkit\.app$/u,
  /\.stytch\.com$/u,
  /\.descope\.com$/u,
  /\.frontegg\.com$/u,
  /\.fusionauth\.io$/u,
  /\.zitadel\.cloud$/u,
];

const parse = (value: string): URL | null => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const hasReturnParam = (url: URL): boolean =>
  [...url.searchParams.keys()].some((key) =>
    RETURN_PARAMS.has(key.toLowerCase())
  );

const hostKey = (url: URL): string => {
  const host = url.hostname.toLowerCase().replace(/^www\./u, "");

  return LOOPBACK_HOSTS.has(host) ? "localhost" : host;
};

const sameHost = (from: URL, to: URL): boolean =>
  hostKey(from) === hostKey(to) &&
  (from.port === to.port || (from.port === "" && to.port === ""));

const languageOf = (tag: string): string =>
  tag.toLowerCase().split(/[-_]/u)[0] ?? "";

const normalPath = (path: string, lang: string): string => {
  const parts = path
    .replace(PAGE_SUFFIX, "")
    .replaceAll(/\/{2,}/gu, "/")
    .split("/");
  const [, first = ""] = parts;
  const language = languageOf(lang);
  const kept =
    language !== "" && LOCALE.test(first) && languageOf(first) === language
      ? ["", ...parts.slice(2)]
      : parts;

  return kept.join("/").toLowerCase().replace(/\/+$/u, "") || "/";
};

const hashPathOf = (url: URL): string =>
  HASH_ROUTE.test(url.hash)
    ? (url.hash.replace(/^#!?/u, "").split("?")[0] ?? "")
    : "";

const onLoginPath = (url: URL): boolean =>
  LOGIN_PATH.test(url.pathname) || LOGIN_PATH.test(hashPathOf(url));

const hashRouteOf = (url: URL, lang: string): string =>
  HASH_ROUTE.test(url.hash)
    ? normalPath(url.hash.replace(/^#!?/u, "").split("?")[0] ?? "/", lang)
    : "/";

const routeOf = (url: URL, lang: string): string => {
  const hash = hashRouteOf(url, lang);

  return `${normalPath(url.pathname, lang)}${hash === "/" ? "" : `#${hash}`}`;
};

const inside = (outer: string, inner: string): boolean =>
  outer === "/" || inner === outer || inner.startsWith(`${outer}/`);

const landingOf = (requested: string, final: string, lang = ""): Landing => {
  const from = parse(requested);
  const to = parse(final);

  if (from === null || to === null) {
    return "same";
  }

  if (!sameHost(from, to)) {
    return "redirected";
  }

  const a = routeOf(from, lang);
  const b = routeOf(to, lang);

  const [, first = ""] = to.pathname.split("/");

  const added =
    ADDED_LOCALE.test(first) &&
    (lang === "" || languageOf(first) === languageOf(lang)) &&
    routeOf(to, first) === a;

  if (a === b || added) {
    return "same";
  }

  const hashFrom = hashRouteOf(from, lang);
  const hashTo = hashRouteOf(to, lang);

  if (hashFrom !== "/" && hashTo !== "/" && !inside(hashFrom, hashTo)) {
    return "redirected";
  }

  return inside(a, b) ? "moved" : "redirected";
};

const decoded = (part: string): string => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

const countOf = (text: string, pattern: RegExp): number =>
  text.match(pattern)?.length ?? 0;

const shaped = (text: string): boolean =>
  (LOWER_DIGITS.test(text) &&
    countOf(text, DIGIT) >= text.length * DIGIT_SHARE) ||
  (text.length >= RUN_MIN &&
    !SEPARATOR.test(text) &&
    countOf(text, CAMEL) >= CASE_FLIPS) ||
  (text.length >= MIXED_MIN &&
    /[A-Z]/u.test(text) &&
    /[a-z]/u.test(text) &&
    countOf(text, DIGIT_RUN) >= MIXED_RUNS);

const secret = (part: string): boolean => {
  const text = decoded(part);

  return (
    countOf(part, ESCAPED) >= ESCAPES_MIN ||
    [JWT, PADDED, UUID, HEX, PREFIXED, SHOUTED].some((pattern) =>
      pattern.test(text)
    ) ||
    shaped(text)
  );
};

const redact = (path: string): string =>
  path
    .split("/")
    .map((part) => (secret(part) ? ":token" : part))
    .join("/");

const shownUrl = (url: string): string => {
  const parsed = parse(url);

  if (parsed === null) {
    return "";
  }

  const hash = HASH_ROUTE.test(parsed.hash)
    ? redact(parsed.hash.split("?")[0] ?? "")
    : "";

  return `${parsed.origin}${redact(parsed.pathname)}${hash}`;
};

const samePage = (a: string, b: string): boolean =>
  landingOf(a, b) === "same" || landingOf(b, a) === "same";

const sameSite = (a: string, b: string): boolean => {
  const from = parse(a);
  const to = parse(b);

  return from !== null && to !== null && sameHost(from, to);
};

const formOf = (facts: FormFacts): Form | null => {
  if (
    facts.banner ||
    facts.signup ||
    facts.content ||
    facts.modal ||
    facts.fields > MAX_FIELDS ||
    facts.controls > MAX_CONTROLS ||
    facts.words > MAX_WORDS
  ) {
    return null;
  }

  if (facts.passwords > 0) {
    return facts.passwords === 1 && !facts.fresh && facts.wording
      ? "password"
      : null;
  }

  if (facts.providers > 0) {
    return facts.wording ? "providers" : null;
  }

  return facts.identifiers > 0 &&
    facts.strong &&
    facts.fields <= MAX_ID_FIELDS &&
    facts.controls <= MAX_ID_CONTROLS &&
    facts.words <= MAX_ID_WORDS
    ? "identifier"
    : null;
};

const formNearby = (requested: string, facts: FormFacts | null): boolean => {
  const from = parse(requested);

  if (
    from === null ||
    facts === null ||
    onLoginPath(from) ||
    facts.banner ||
    facts.signup ||
    facts.fields > MAX_FIELDS ||
    (!facts.content && !facts.modal) ||
    (!facts.modal && (facts.controls > MAX_CONTROLS || facts.words > MAX_WORDS))
  ) {
    return false;
  }

  if (facts.passwords > 0) {
    return facts.passwords === 1 && !facts.fresh && facts.wording;
  }

  return facts.providers > 1
    ? facts.wording
    : facts.identifiers > 0 && facts.strong && facts.fields <= MAX_ID_FIELDS;
};

const possibleOf = (
  requested: string,
  facts: FormFacts | null
): Nearby | null => {
  if (facts === null || !formNearby(requested, facts)) {
    return null;
  }

  return facts.modal || (!facts.article && facts.words <= MAX_ID_WORDS)
    ? "possible"
    : "present";
};

const formKindOf = (facts: FormFacts | null): Form | null => {
  if (facts === null) {
    return null;
  }

  if (facts.passwords > 0) {
    return "password";
  }

  if (facts.providers > 0) {
    return "providers";
  }

  return facts.identifiers > 0 ? "identifier" : null;
};

const formSignInOf = (
  requested: string,
  final: string,
  facts: FormFacts | null
): SignIn | null => {
  const from = parse(requested);
  const form = facts === null ? null : formOf(facts);

  if (from === null || form === null || onLoginPath(from)) {
    return null;
  }

  return { final, form, requested, signals: ["login_form"] };
};

const signInOf = (
  requested: string,
  final: string,
  status: number | undefined
): SignIn | null => {
  const from = parse(requested);
  const to = parse(final);

  if (from === null || to === null) {
    return null;
  }

  const strong: Signal[] = [];
  const moved =
    from.origin !== to.origin ||
    from.pathname.replace(/\/+$/u, "") !== to.pathname.replace(/\/+$/u, "") ||
    hashPathOf(from) !== hashPathOf(to);

  if (status === UNAUTHORIZED) {
    strong.push("status");
  }

  if (moved) {
    if (
      from.hostname !== to.hostname &&
      IDENTITY_HOSTS.some((host) => host.test(to.hostname))
    ) {
      strong.push("identity_host");
    }

    if (onLoginPath(to) && !onLoginPath(from)) {
      strong.push("login_path");
    }
  }

  if (strong.length === 0) {
    return null;
  }

  const signals: Signal[] = [
    ...(status === FORBIDDEN ? ["status" as const] : []),
    ...strong,
    ...(moved && hasReturnParam(to) && !hasReturnParam(from)
      ? ["return_param" as const]
      : []),
  ];

  return { final, requested, signals };
};

const onSignInPage = (value: string): boolean => {
  const url = parse(value);

  return (
    url !== null &&
    (LOGIN_PATH.test(url.pathname) ||
      IDENTITY_HOSTS.some((host) => host.test(url.hostname)))
  );
};

export type { Form, FormFacts, Landing, Nearby, SignIn };
export {
  FORM_PROBE,
  LANG_PROBE,
  formKindOf,
  formOf,
  formSignInOf,
  landingOf,
  onSignInPage,
  possibleOf,
  samePage,
  sameSite,
  shownUrl,
  signInOf,
};
