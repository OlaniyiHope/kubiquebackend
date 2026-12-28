export const env = process.env,
  prod = env.NODE_ENV === "production" || !!env.VERCEL,
  port = Number(env.PORT || 4000),
  baseURL = env.APP_URL || "http://localhost:5173";
// Set REQUIRE_EMAIL_VERIFICATION=false only during the no-mail rollout.
// export const requireVerification = env.REQUIRE_EMAIL_VERIFICATION !== "false";
// Email verification temporarily disabled
export const requireVerification = false;
export const canReset = !!env.SMTP_URL || !prod;
if (prod && env.SMTP_URL && !env.MAIL_FROM)
  throw Error("MAIL_FROM required with SMTP");
if (prod && !env.MONGODB_URI) throw Error("Set MONGODB_URI for Vercel");
if (
  prod &&
  ((env.BETTER_AUTH_SECRET || "").length < 32 ||
    !baseURL.startsWith("https://") ||
    (requireVerification && !env.SMTP_URL))
)
  throw Error("Configure production environment first");
if (new URL(baseURL).origin !== baseURL)
  throw Error("APP_URL must be an origin without a trailing slash");
export const google = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
