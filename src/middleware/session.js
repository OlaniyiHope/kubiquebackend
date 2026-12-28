import { auth } from "../config/auth.js";
import { baseURL, requireVerification } from "../config/env.js";
import { fromNodeHeaders } from "better-auth/node";
import { requireThat } from "./errors.js";
export async function verified(req, res, next) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  requireThat(
    session?.user?.id && (!requireVerification || session.user.emailVerified),
    401,
    "Login required",
  );
  if (!["GET", "HEAD"].includes(req.method)) {
    requireThat(
      req.get("origin") === baseURL,
      403,
      "Origin must match APP_URL",
    );
    requireThat(req.is("application/json"), 415, "Send JSON");
  }
  req.user = session.user;
  next();
}
