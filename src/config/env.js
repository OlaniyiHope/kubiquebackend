export const env = process.env;

export const prod =
  env.NODE_ENV === "production" || !!env.VERCEL || !!env.RENDER;

export const port = Number(env.PORT || 4000);

export const baseURL =
  env.APP_URL?.trim() || "http://localhost:5173";

// Email verification temporarily disabled
export const requireVerification = false;

// Password recovery
export const canReset = !!env.SMTP_URL || !prod;

// Google authentication
export const google = !!(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
);

// Production environment validation
if (prod) {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is missing");
  }

  if (env.BETTER_AUTH_SECRET.trim().length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must contain at least 32 characters"
    );
  }

  if (!env.APP_URL) {
    throw new Error("APP_URL is missing");
  }

  if (!baseURL.startsWith("https://")) {
    throw new Error("APP_URL must start with https://");
  }

  if (env.SMTP_URL && !env.MAIL_FROM) {
    throw new Error("MAIL_FROM is required when SMTP is configured");
  }
}

if (new URL(baseURL).origin !== baseURL) {
  throw new Error("APP_URL must not contain a trailing slash");
}