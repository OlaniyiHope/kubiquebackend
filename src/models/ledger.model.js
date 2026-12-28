import { z } from "zod";
const label = z.string().trim().min(1).max(180);
const money = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const code = label.max(60);
const category = z.enum([
  "Assets",
  "Liabilities",
  "Equity",
  "Revenue",
  "Expenses",
]);
const line = z
  .strictObject({ code, debit: money, credit: money })
  .refine((v) => !(v.debit && v.credit), "Use one side only");
export const project = z.strictObject({
  name: label,
  year: z.number().int().min(1900).max(9999),
  currency: z.string().regex(/^[A-Z]{3}$/),
  client: label.optional(),
});
export const balance = z.strictObject({
  accounts: z
    .array(line.safeExtend({ name: label, category: category.optional() }))
    .min(2)
    .max(10000),
});
export const mapping = z.strictObject({
  mappings: z.array(z.strictObject({ code, category })).min(1).max(10000),
});
export const journal = z.strictObject({
  description: label,
  date: z.iso.date(),
  lines: z.array(line).min(2).max(500),
});
export const note = z.strictObject({
  title: label,
  text: z.string().trim().min(1).max(30000),
});
export const group = z.strictObject({
  ids: z.array(z.uuid()).min(2).max(20),
  eliminations: z.array(line).max(1000).default([]),
});
export const lock = z.strictObject({ locked: z.boolean(), reason: label });
