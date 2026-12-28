import { ZodError } from "zod";
export function requireThat(ok, status, message) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export function errors(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError)
    return res.status(422).json({
      message: "Invalid input",
      issues: err.issues
        .slice(0, 10)
        .map(({ path, message }) => ({ path, message })),
    });
  const status = err.status || 500;
  if (status >= 500) console.error("API failure", err.name, err.code);
  res.status(status).json({
    message:
      status >= 500
        ? "Service unavailable"
        : err.type === "entity.parse.failed"
          ? "Invalid JSON"
          : err.message,
  });
}
