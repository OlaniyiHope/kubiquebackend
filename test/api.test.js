import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
test("registration, isolation, balances, journals, locking and consolidation", async (t) => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    APP_URL: "http://localhost:3000",
    MONGODB_URI: "",
    SQLITE_PATH: ":memory:",
    SMTP_URL: "",
    VERCEL: "",
    BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
  });
  const app = (await import("../src/app.js")).default;
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const origin = process.env.APP_URL;
  let cookie = "",
    link = "";
  const log = console.log;
  t.mock.method(console, "log", (...args) => {
    if (args[0] === "Development mailbox:") link = args[2];
    else log(...args);
  });
  async function call(path, method = "GET", body, status = 200, rev) {
    const r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        redirect: "manual",
        headers: {
          origin,
          cookie,
          "Content-Type": "application/json",
          ...(rev ? { "X-Revision": String(rev) } : {}),
        },
        body: JSON.stringify(body),
      },
    );
    const text = await r.text();
    assert.equal(r.status, status, path + " " + (r.status >= 400 ? text : ""));
    if (path === "auth/sign-in/email")
      cookie = r.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
    return text && r.headers.get("content-type")?.includes("json")
      ? JSON.parse(text)
      : null;
  }
  async function login(name) {
    cookie = "";
    link = "";
    const email = name + "@example.com",
      password = randomBytes(24).toString("hex") + "A!";
    await call("auth/sign-up/email", "POST", {
      username: name,
      name,
      password,
      email,
      callbackURL: "/?verified=1",
    });
    assert.ok(link);
    const u = new URL(link);
    await call(u.pathname.slice(5) + u.search, "GET", undefined, 302);
    await call("auth/sign-in/email", "POST", { email, password });
  }
  await call("workspace", "GET", undefined, 401);
  await login("accountone");
  await call("workspace", "PUT", { projects: ["Demo"] }, 204);
  assert.deepEqual(await call("workspace"), { projects: ["Demo"] });
  const start = { name: "Unit A", currency: "NGN", year: 2025 };
  const root = "engagements";
  const first = await call(root, "POST", start, 201);
  const base = root + "/" + first.id;
  const accounts = [
    { code: "100", name: "Cash", debit: 500, credit: 0, category: "Assets" },
    { code: "400", name: "Sales", debit: 0, credit: 500, category: "Revenue" },
  ];
  await call(
    base + "/trial-balance",
    "PUT",
    { accounts: [accounts[0], accounts[0]] },
    422,
    1,
  );
  await call(base + "/trial-balance", "PUT", { accounts }, 200, 1);
  await call(base + "/trial-balance", "PUT", { accounts }, 409, 1);
  const entry = {
    date: "2025-12-20",
    description: "Sales",
    lines: [
      { code: "100", debit: 40, credit: 0 },
      { code: "400", debit: 0, credit: 40 },
    ],
  };
  await call(
    base + "/journals",
    "POST",
    { ...entry, lines: [entry.lines[0], { ...entry.lines[1], credit: 10 }] },
    422,
    2,
  );
  const { journals } = await call(base + "/journals", "POST", entry, 200, 2);
  const j = base + "/journals/" + journals[0].id;
  await call(j + "/post", "POST", {}, 200, 3);
  assert.equal((await call(base + "/reports")).profitAndLoss.result, 540);
  await call(j + "/reverse", "POST", {}, 200, 4);
  await call(j + "/reverse", "POST", {}, 409, 5);
  await call(
    base + "/lock",
    "PUT",
    { locked: true, reason: "Reviewed" },
    200,
    5,
  );
  await call(base + "/journals", "POST", entry, 409, 6);
  const b = await call(root, "POST", { ...start, name: "Unit B" }, 201);
  await call(root + "/" + b.id + "/trial-balance", "PUT", { accounts }, 200, 1);
  const group = await call(root + "/consolidate", "POST", {
    ids: [first.id, b.id],
    eliminations: [
      { code: "400", debit: 50, credit: 0 },
      { code: "100", debit: 0, credit: 50 },
    ],
  });
  assert.equal(group.profitAndLoss.result, 950);
  await login("accounttwo");
  assert.deepEqual(await call("workspace"), {});
  await call(base, "GET", undefined, 404);
  await call(root + "/consolidate", "POST", { ids: [first.id, b.id] }, 404);
});
