import { MongoClient } from "mongodb";
import { env } from "./env.js";
export const client = env.MONGODB_URI
  ? await new MongoClient(env.MONGODB_URI).connect()
  : null;
export const db = client
  ? client.db()
  : new (await import("node:sqlite")).DatabaseSync(
      env.SQLITE_PATH || "kubique.sqlite",
    );

if (client) await db.collection("engagements").createIndex({ owner: 1 });
else
  db.exec(
    "CREATE TABLE IF NOT EXISTS engagements (id TEXT PRIMARY KEY,owner TEXT,revision INTEGER,payload TEXT); CREATE TABLE IF NOT EXISTS workspaces (owner TEXT PRIMARY KEY, payload TEXT)",
  );
