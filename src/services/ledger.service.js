import { randomUUID } from "node:crypto";
import { requireThat } from "../middleware/errors.js";
import * as schema from "../models/ledger.model.js";
const check = (condition, message) => requireThat(condition, 422, message);
const sum = (a, b) => {
  const result = a + b;
  check(Number.isSafeInteger(result), "Amount exceeds safe integer range");
  return result;
};
function balanced(lines, accounts) {
  const valid = accounts && new Set(accounts.map((a) => a.code));
  const distinct = new Set();
  let debit = 0,
    credit = 0;
  for (const r of lines) {
    check(!distinct.has(r.code), "Duplicate account code " + r.code);
    distinct.add(r.code);
    if (valid) {
      check(valid.has(r.code), "Unknown account " + r.code);
      check(r.debit || r.credit, "Journal lines must be nonzero");
    }
    debit = sum(debit, r.debit);
    credit = sum(credit, r.credit);
  }
  check(
    debit > 0 && debit === credit,
    "Positive debit and credit totals must match",
  );
}
export function create(body) {
  return {
    ...schema.project.parse(body),
    id: randomUUID(),
    revision: 0,
    locked: false,
    accounts: [],
    journals: [],
    notes: [],
    audit: [],
  };
}
export function update(item, action, body, id) {
  requireThat(!item.locked || action === "lock", 409, "Engagement is locked");
  switch (action) {
    case "balance": {
      requireThat(
        !item.journals.length,
        409,
        "Cannot replace opening accounts after creating journals",
      );
      const { accounts } = schema.balance.parse(body);
      balanced(accounts);
      item.accounts = accounts;
      break;
    }
    case "mapping": {
      const { mappings } = schema.mapping.parse(body);
      const byCode = new Map(item.accounts.map((a) => [a.code, a]));
      check(
        new Set(mappings.map((m) => m.code)).size === mappings.length,
        "Duplicate mapping",
      );
      for (const m of mappings) {
        check(byCode.has(m.code), "Unknown account " + m.code);
        byCode.get(m.code).category = m.category;
      }
      break;
    }
    case "journal": {
      const entry = schema.journal.parse(body);
      check(
        Number(entry.date.slice(0, 4)) === item.year,
        "Outside engagement year",
      );
      balanced(entry.lines, item.accounts);
      item.journals.push({ ...entry, id: randomUUID(), status: "draft" });
      break;
    }
    case "post":
    case "void":
    case "reverse": {
      const entry = item.journals.find((j) => j.id === id);
      requireThat(entry, 404, "Journal not found");
      if (action === "reverse") {
        requireThat(
          entry.status === "posted" && !entry.reversedBy && !entry.reverses,
          409,
          "Cannot reverse this journal",
        );
        entry.reversedBy = randomUUID();
        item.journals.push({
          id: entry.reversedBy,
          status: "posted",
          reverses: id,
          date: entry.date,
          description: "Reversal of " + id,
          lines: entry.lines.map(({ code, debit, credit }) => ({
            code,
            debit: credit,
            credit: debit,
          })),
        });
      } else {
        requireThat(
          entry.status === "draft",
          409,
          "Journal is no longer a draft",
        );
        entry.status = action === "post" ? "posted" : "void";
      }
      trialBalance(item);
      break;
    }
    case "note":
      item.notes.push({ ...schema.note.parse(body), id: randomUUID() });
      break;
    case "lock": {
      const change = schema.lock.parse(body);
      if (change.locked) {
        requireThat(
          !item.journals.some((j) => j.status === "draft"),
          409,
          "Resolve draft journals first",
        );
        report(trialBalance(item));
      }
      item.locked = change.locked;
      break;
    }
    default:
      throw Error("Unknown command");
  }
}
export function trialBalance(item) {
  const values = new Map(item.accounts.map((a) => [a.code, { ...a }]));
  for (const j of item.journals)
    if (j.status === "posted")
      for (const line of j.lines) {
        const a = values.get(line.code);
        a.debit = sum(a.debit, line.debit);
        a.credit = sum(a.credit, line.credit);
      }
  return net([...values.values()]);
}
function net(rows) {
  return rows.map((a) => ({
    ...a,
    debit: Math.max(0, a.debit - a.credit),
    credit: Math.max(0, a.credit - a.debit),
  }));
}
export function report(rows) {
  check(rows.length, "Import a balance first");
  const totals = {
    Assets: 0,
    Liabilities: 0,
    Equity: 0,
    Revenue: 0,
    Expenses: 0,
  };
  for (const { category, debit, credit } of rows) {
    check(category, "Map all accounts first");
    totals[category] = sum(
      totals[category],
      ["Assets", "Expenses"].includes(category)
        ? debit - credit
        : credit - debit,
    );
  }
  const { Assets, Liabilities, Equity, Revenue, Expenses } = totals;
  const result = sum(Revenue, -Expenses);
  const difference = sum(Assets, -sum(sum(Liabilities, Equity), result));
  check(!difference, "Statement out of balance");
  return {
    profitAndLoss: { Revenue, Expenses, result },
    financialPosition: {
      Assets,
      Liabilities,
      Equity,
      currentResult: result,
      difference,
    },
  };
}
export function consolidate(items, eliminations) {
  const rows = new Map();
  for (const item of items) {
    check(
      item.year === items[0].year && item.currency === items[0].currency,
      "Currency and year must agree",
    );
    const balances = trialBalance(item);
    report(balances);
    for (const a of balances) {
      const current = rows.get(a.code) || { ...a, debit: 0, credit: 0 };
      check(
        current.category === a.category && current.name === a.name,
        "Inconsistent chart for " + a.code,
      );
      current.debit = sum(current.debit, a.debit);
      current.credit = sum(current.credit, a.credit);
      rows.set(a.code, current);
    }
  }
  if (eliminations.length) balanced(eliminations, [...rows.values()]);
  for (const line of eliminations) {
    const a = rows.get(line.code);
    a.debit = sum(a.debit, line.debit);
    a.credit = sum(a.credit, line.credit);
  }
  const accounts = net([...rows.values()]);
  return {
    year: items[0].year,
    currency: items[0].currency,
    sources: items.map(({ id, revision }) => ({ id, revision })),
    accounts,
    ...report(accounts),
  };
}
