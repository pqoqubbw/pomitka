type Signal = "status" | "login_path" | "identity_host" | "return_param";

type SignIn = { requested: string; final: string; signals: Signal[] };

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

const LOGIN_PATH =
  /(?:^|\/)(?:log-?in|sign-?in|sign_in|auth|authorize|oauth2?|sso|saml|cas|session\/new|sessions\/new)(?:[/.]|$)/iu;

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
    from.pathname.replace(/\/+$/u, "") !== to.pathname.replace(/\/+$/u, "");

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

    if (LOGIN_PATH.test(to.pathname) && !LOGIN_PATH.test(from.pathname)) {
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

export type { SignIn };
export { onSignInPage, signInOf };
