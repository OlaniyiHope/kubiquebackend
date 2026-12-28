import app from "./src/app.js";
import { port, prod } from "./src/config/env.js";
app.listen(port, prod ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("Kubique API listening on port", port),
);
