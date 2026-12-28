import { Router } from "express";
import {
  list,
  create,
  change,
  read,
  consolidate,
} from "../controllers/engagement.controller.js";
const router = Router();
router.get("/", list);
router.post("/", create);
router.post("/consolidate", consolidate);
router.get("/:id", read());
router.put("/:id/trial-balance", change("balance"));
router.get("/:id/trial-balance", read("balance"));
router.put("/:id/mappings", change("mapping"));
router.post("/:id/journals", change("journal"));
for (const action of ["post", "void", "reverse"])
  router.post("/:id/journals/:journalId/" + action, change(action));
router.post("/:id/notes", change("note"));
router.put("/:id/lock", change("lock"));
for (const view of ["reports", "audit", "journals", "notes", "accounts"])
  router.get("/:id/" + view, read(view));
export default router;
