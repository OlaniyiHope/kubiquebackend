import { env, baseURL, google, requireVerification, canReset } from "./env.js";
import { db, client } from "./database.js";
import { send } from "../services/mail.service.js";
import { betterAuth } from "better-auth";
import { username } from "better-auth/plugins";
import { getMigrations } from "better-auth/db/migration";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { randomBytes } from "node:crypto";
const options = {
  baseURL,
  secret: env.BETTER_AUTH_SECRET || randomBytes(48).toString("hex"),
  database: client ? mongodbAdapter(db, { client }) : db,
  plugins: [username()],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: false,
    requireEmailVerification: requireVerification,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 1800,
    ...(canReset
      ? {
          sendResetPassword: ({ user, url }) =>
            send(user, url, "Reset your Kubique password"),
        }
      : {}),
  },
  emailVerification: requireVerification
    ? {
        sendOnSignUp: true,
        sendOnSignIn: true,
        autoSignInAfterVerification: false,
        sendVerificationEmail: ({ user, url }) =>
          send(user, url, "Verify your Kubique email"),
      }
    : undefined,
  socialProviders: google
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          prompt: "select_account",
        },
      }
    : {},
  session: { expiresIn: 28800 },
  rateLimit: { enabled: true, max: 80, window: 60 },
};
if (!client) await (await getMigrations(options)).runMigrations();
export const auth = betterAuth(options);
