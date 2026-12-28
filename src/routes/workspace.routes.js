import { Router } from "express";
import { load, save } from "../controllers/workspace.controller.js";
export default Router().get("/", load).put("/", save);
