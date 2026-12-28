import { db, client } from "../config/database.js";
export async function read(owner) {
  const row = client
    ? await db.collection("workspaces").findOne({ _id: owner })
    : db.prepare("SELECT payload FROM workspaces WHERE owner=?").get(owner);
  return row?.payload || "{}";
}
export async function write(owner, payload) {
  if (client)
    await db
      .collection("workspaces")
      .updateOne({ _id: owner }, { $set: { payload } }, { upsert: true });
  else
    db.prepare("INSERT OR REPLACE INTO workspaces VALUES (?,?)").run(
      owner,
      payload,
    );
}
