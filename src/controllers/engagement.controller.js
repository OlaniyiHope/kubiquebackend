import * as model from "../models/engagement.model.js";
import * as ledger from "../services/ledger.service.js";
import { group } from "../models/ledger.model.js";
import { requireThat } from "../middleware/errors.js";
export async function list(req, res) {
  res.json(await model.list(req.user.id));
}
async function commit(req, res, item, action) {
  item.revision++;
  item.audit.push({
    action,
    revision: item.revision,
    actor: req.user.id,
    at: new Date().toISOString(),
    journal:
      req.params.journalId ||
      (action === "journal" ? item.journals.at(-1).id : undefined),
    reason: action === "lock" ? req.body.reason : undefined,
  });
  await model.put(req.user.id, item);
  res.status(action === "create" ? 201 : 200).json(item);
}
export async function create(req, res) {
  await commit(req, res, ledger.create(req.body), "create");
}
export function change(action) {
  return async (req, res) => {
    const item = await model.get(req.user.id, req.params.id);
    requireThat(
      req.get("X-Revision"),
      428,
      "Supply X-Revision from the latest engagement",
    );
    requireThat(
      req.get("X-Revision") === String(item.revision),
      409,
      "Stale revision",
    );
    ledger.update(item, action, req.body, req.params.journalId);
    await commit(req, res, item, action);
  };
}
export function read(view) {
  return async (req, res) => {
    const item = await model.get(req.user.id, req.params.id);
    if (!view) return res.json(item);
    if (view === "reports")
      return res.json({
        currency: item.currency,
        year: item.year,
        revision: item.revision,
        ...ledger.report(ledger.trialBalance(item)),
      });
    if (view === "balance") return res.json(ledger.trialBalance(item));
    res.json(item[view]);
  };
}
export async function consolidate(req, res) {
  const { ids, eliminations } = group.parse(req.body);
  requireThat(new Set(ids).size === ids.length, 422, "Duplicate engagement");
  const items = [];
  for (const id of ids) items.push(await model.get(req.user.id, id));
  res.json(ledger.consolidate(items, eliminations));
}
