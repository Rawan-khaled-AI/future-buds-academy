import "server-only";

export function parseAuthConfiguration(values: {
  APP_BASE_URL?: string;
  BETTER_AUTH_SECRET?: string;
  AUTH_RATE_LIMIT_SECRET?: string;
}) {
  const fail = () => new Error("Invalid authentication configuration");
  try {
    if (!values.APP_BASE_URL) throw fail();
    const url = new URL(values.APP_BASE_URL);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      (url.protocol !== "https:" && !(local && url.protocol === "http:"))) throw fail();
    const secret = values.BETTER_AUTH_SECRET;
    const rateSecret = values.AUTH_RATE_LIMIT_SECRET;
    if (!secret || !rateSecret || !/^[a-f0-9]{64}$/i.test(secret) ||
        !/^[a-f0-9]{64}$/i.test(rateSecret) || secret.toLowerCase() === rateSecret.toLowerCase()) {
      throw fail();
    }
    return Object.freeze({ origin: url.origin, secret, rateSecret, secure: url.protocol === "https:" });
  } catch {
    throw fail();
  }
}

export function getAuthConfiguration() {
  return parseAuthConfiguration({
    APP_BASE_URL: process.env.APP_BASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    AUTH_RATE_LIMIT_SECRET: process.env.AUTH_RATE_LIMIT_SECRET,
  });
}
