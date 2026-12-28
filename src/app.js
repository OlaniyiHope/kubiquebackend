import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  google,
  env,
  requireVerification,
  canReset,
  prod,
} from "./config/env.js";
import { mountAuth } from "./routes/auth.routes.js";
import { verified } from "./middleware/session.js";
import { errors } from "./middleware/errors.js";
import workspace from "./routes/workspace.routes.js";
import engagements from "./routes/engagement.routes.js";
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  next();
});
app.get(["/", "/api/health"], (_, res) =>
  res.json({ service: "Kubique API", ok: true }),
);
app.get("/api/config", (_, res) =>
  res.json({
    google,
    local: !prod && !env.SMTP_URL,
    requireVerification,
    canReset,
  }),
);
if (!canReset)
  app.use(
    ["/api/auth/request-password-reset", "/api/auth/reset-password"],
    (_, res) =>
      res
        .status(503)
        .json({ message: "Email recovery is currently unavailable." }),
  );
mountAuth(app);
app.use(
  "/api",
  rateLimit({ windowMs: 60000, limit: 180 }),
  verified,
  express.json({ limit: "10mb" }),
);
app.use("/api/workspace", workspace);
app.use("/api/engagements", engagements);
app.use((req, res) => res.status(404).json({ message: "Endpoint not found" }));
app.use(errors);
export default app;
