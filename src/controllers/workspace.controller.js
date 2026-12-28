import * as workspace from "../models/workspace.model.js";
import { z } from "zod";
export async function load(req, res) {
  res.type("json").send(await workspace.read(req.user.id));
}
export async function save(req, res) {
  const body = z.looseObject({}).parse(req.body);
  await workspace.write(req.user.id, JSON.stringify(body));
  res.sendStatus(204);
}
