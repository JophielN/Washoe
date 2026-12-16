import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const pages = JSON.parse(
  fs.readFileSync(".superdesign/flow-pages-short.json", "utf8"),
);

const scriptPath = path.join(".superdesign", "_run-flow.ps1");
const pagesJson = JSON.stringify(pages).replace(/'/g, "''");
const ps = `
$ErrorActionPreference = 'Stop'
$pages = '${pagesJson}'
& npx --yes @superdesign/cli@latest execute-flow-pages --draft-id 40659229-46b6-46d2-824e-c46389addc7c --pages $pages --context-file apps/web/src/lib/navigation.ts apps/web/src/components/layout/sidebar.tsx apps/web/src/app/globals.css .superdesign/init/theme.md .superdesign/init/routes.md
`;
fs.writeFileSync(scriptPath, ps, "utf8");

const result = spawnSync(
  "powershell.exe",
  ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath],
  {
    encoding: "utf8",
    cwd: process.cwd(),
    maxBuffer: 20 * 1024 * 1024,
  },
);

process.stdout.write(result.stdout || "");
process.stderr.write(result.stderr || "");
fs.writeFileSync(
  ".superdesign/flow-pages-result.txt",
  `${result.stdout || ""}\n${result.stderr || ""}`,
  "utf8",
);
process.exit(result.status ?? 1);
