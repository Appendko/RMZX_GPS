// The Cheat Engine table (Steam version), run with a fake game.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.join(__dirname, "..");
const lua = ["lua5.4", "lua"].find((name) => /5\.4/.test(spawnSync(name, ["-v"], { encoding: "utf8" }).stdout || ""));

test("GPS.CT writes the right state.js", { skip: lua ? false : "Lua 5.4 is not installed" }, () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "zxgps-"));
  for (const f of ["index.html", "route.js"]) fs.writeFileSync(path.join(folder, f), "");
  const run = spawnSync(lua, ["tests/ct_mock.lua", folder + path.sep], { cwd: root, encoding: "utf8" });
  fs.rmSync(folder, { recursive: true });
  assert.equal(run.stderr, "");
  assert.equal(run.stdout.trim(), "ok");
});

test("GPS.CT holds the current tools/gps_ct.lua and cannot write to the game", () => {
  const source = fs.readFileSync(path.join(root, "tools/gps_ct.lua"), "utf8").replace(/\r/g, "");
  const table = fs.readFileSync(path.join(root, "GPS.CT"), "utf8").replace(/\r/g, "");
  const inside = table.match(/<LuaScript>([\s\S]*)<\/LuaScript>/)[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  assert.equal(inside, source, "run: python tools/build_ct.py");
  assert.doesNotMatch(source, /write(Bytes|Integer|Qword|SmallInteger|Float|Double|String)|autoAssemble|debugProcess|inject/i);
});
