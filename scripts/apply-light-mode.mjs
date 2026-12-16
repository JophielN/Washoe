import fs from "node:fs";
import path from "node:path";

const root = path.resolve("apps/web/src");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) out.push(full);
  }
  return out;
}

for (const file of walk(root)) {
  let src = fs.readFileSync(file, "utf8");
  const before = src;

  // Protect primary-button text-white with placeholders
  const protectedSpans = [];
  src = src.replace(
    /(bg-washoe-primary[^\n"']*?)(text-white)/g,
    (m, a, b) => {
      const key = `__KEEP_WHITE_${protectedSpans.length}__`;
      protectedSpans.push(b);
      return `${a}${key}`;
    },
  );
  src = src.replace(
    /(nav-active[^\n"']*?)(text-white)|(\bbg-\[#3b82f6\][^\n"']*?)(text-white)/g,
    (m) => m,
  );

  src = src.replaceAll("text-white", "text-washoe-text");
  src = src.replaceAll("hover:text-white", "hover:text-washoe-text");

  protectedSpans.forEach((val, i) => {
    src = src.replace(`__KEEP_WHITE_${i}__`, val);
  });

  // Chart / tooltip hardcoded dark colors → light
  src = src.replaceAll('stroke="#1c2740"', 'stroke="#e2e8f0"');
  src = src.replaceAll('background: "#121a2b"', 'background: "#ffffff"');
  src = src.replaceAll('border: "1px solid #1c2740"', 'border: "1px solid #e2e8f0"');
  src = src.replaceAll('tick={{ fill: "#94a3b8", fontSize: 12 }}', 'tick={{ fill: "#64748b", fontSize: 12 }}');

  if (src !== before) {
    fs.writeFileSync(file, src, "utf8");
    console.log("updated", path.relative(process.cwd(), file));
  }
}
