import { client, db } from "../config/database.js";
import { requireThat } from "../middleware/errors.js";
const collection = client && db.collection("engagements");
export async function list(owner) {
  const rows = client
    ? await collection.find({ owner }, { projection: { payload: 1 } }).toArray()
    : db.prepare("SELECT payload FROM engagements WHERE owner=?").all(owner);
  return rows.map(({ payload }) => {
    const { id, name, currency, year, revision, locked } = JSON.parse(payload);
    return { id, name, currency, year, revision, locked };
  });
}
export async function get(owner, id) {
  const row = client
    ? await collection.findOne({ _id: id, owner })
    : db
        .prepare("SELECT payload FROM engagements WHERE owner=? AND id=?")
        .get(owner, id);
  requireThat(row, 404, "Engagement not found");
  return JSON.parse(row.payload);
}
// Keep journal transitions, audit history and the revision in a single atomic write.
export async function put(owner, item) {
  const { id, revision } = item,
    payload = JSON.stringify(item);
  requireThat(
    Buffer.byteLength(payload) <= 12000000,
    413,
    "Engagement size limit reached",
  );
  if (revision === 1) {
    if (client)
      await collection.insertOne({ _id: id, owner, revision, payload });
    else
      db.prepare("INSERT INTO engagements VALUES (?,?,?,?)").run(
        id,
        owner,
        revision,
        payload,
      );
    return;
  }
  const updated = client
    ? (
        await collection.updateOne(
          { _id: id, owner, revision: revision - 1 },
          { $set: { revision, payload } },
        )
      ).matchedCount
    : db
        .prepare(
          "UPDATE engagements SET revision=?,payload=? WHERE id=? AND owner=? AND revision=?",
        )
        .run(revision, payload, id, owner, revision - 1).changes;
  requireThat(updated, 409, "Concurrent update. Reload and retry.");
}
