import { toNodeHandler } from "better-auth/node";
import { auth } from "../config/auth.js";
import { rateLimit } from "express-rate-limit";
export function mountAuth(app) {
  app.use("/api/auth", rateLimit({ windowMs: 60000, limit: 90 }));
  app.all("/api/auth/*path", toNodeHandler(auth));
}
