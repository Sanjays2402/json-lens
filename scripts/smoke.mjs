// Smoke test: validates manifest.json shape and required files exist.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const must = ["manifest_version","name","version","description"];
for (const k of must) if (!m[k]) { console.error("missing manifest key:", k); process.exit(1); }
if (m.manifest_version !== 3) { console.error("manifest_version must be 3"); process.exit(1); }
for (const p of ["src/popup.html","src/popup.js","src/popup.css","src/background.js","src/content.js","src/viewer.css"])
  if (!fs.existsSync(p)) { console.error("missing file:", p); process.exit(1); }
for (const sz of [16,32,48,128]) if (!fs.existsSync(`icons/icon-${sz}.png`)) { console.error("missing icon:", sz); process.exit(1); }
if (!Array.isArray(m.content_scripts) || !m.content_scripts.length) { console.error("manifest missing content_scripts"); process.exit(1); }
const cs = m.content_scripts[0];
if (!Array.isArray(cs.js) || !cs.js.includes("src/content.js")) { console.error("content_scripts must include src/content.js"); process.exit(1); }
if (!Array.isArray(cs.matches) || !cs.matches.length) { console.error("content_scripts.matches required"); process.exit(1); }
// Validate YAML scalar quoting for non-decimal integers and dates/timestamps.
const contentSrc = fs.readFileSync("src/content.js", "utf8");
const yamlMatch = contentSrc.match(/const YAML_INDENT[\s\S]*?function yamlKey\(/);
assert.ok(yamlMatch, "YAML helpers found in src/content.js");
const yamlCtx = vm.createContext({
  typeOf: (v) => (v === null ? "null" : typeof v),
});
vm.runInContext(yamlMatch[0].replace(/function yamlKey\($/, ""), yamlCtx);
const y = (v) => vm.runInContext(`yamlScalarValue(${JSON.stringify(v)})`, yamlCtx);
assert.equal(y("0x1F"), '"0x1F"');
assert.equal(y("0o17"), '"0o17"');
assert.equal(y("0b101"), '"0b101"');
assert.equal(y("2026-01-01"), '"2026-01-01"');
assert.equal(y("2026-01-01T12:30:00Z"), '"2026-01-01T12:30:00Z"');
assert.equal(y("true"), '"true"');
assert.equal(y("1e3"), '"1e3"');
assert.equal(y("0123"), '"0123"');
assert.equal(y("1_000"), '"1_000"');
assert.equal(y("hello world"), "hello world");
assert.equal(y(42), "42");
assert.equal(y(true), "true");
assert.equal(y(null), "null");
console.log("\u2713 smoke ok");
