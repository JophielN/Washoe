/**
 * Menyalakan / mematikan server PostgreSQL lokal khusus Washoe (port 5433).
 * Usage: npm run db:start | db:stop | db:status
 * Lokasi bisa diganti lewat env WASHOE_DB_DIR dan PG_BIN.
 */
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

const dataDir = process.env.WASHOE_DB_DIR ?? join(homedir(), "washoe-db");
const bin = process.env.PG_BIN ?? "C:/Program Files/PostgreSQL/18/bin";
const action = process.argv[2] ?? "status";

if (!["start", "stop", "status"].includes(action)) {
  console.error("Pilihan: start, stop, status");
  process.exit(1);
}

const run = (cmd) =>
  spawnSync(join(bin, "pg_ctl"), ["-D", dataDir, ...cmd], { stdio: "ignore" });

const running = () => run(["status"]).status === 0;

if (action === "start" && !running()) {
  run(["-l", join(dataDir, "server.log"), "-w", "start"]);
}
if (action === "stop" && running()) run(["-m", "fast", "-w", "stop"]);

const on = running();
console.log(on ? "Database Washoe menyala (port 5433)" : "Database Washoe mati");
process.exit(action === "start" && !on ? 1 : action === "stop" && on ? 1 : 0);
