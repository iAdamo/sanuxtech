/**
 * Writes services/content/snapshot.generated.json from content/.
 * Runs as part of `pnpm build`. See services/content/snapshot.ts for why.
 */
import fs from "node:fs";
import path from "node:path";
import { buildSnapshot, serializeSnapshot } from "../services/content/snapshot.ts";

const out = path.join(process.cwd(), "services/content/snapshot.generated.json");
const next = serializeSnapshot(buildSnapshot());
const prev = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";
if (prev !== next) {
  fs.writeFileSync(out, next);
  console.log("content snapshot: updated services/content/snapshot.generated.json");
} else {
  console.log("content snapshot: up to date");
}
