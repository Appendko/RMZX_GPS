// The arrow in the emulator (route.lua) and the page (route.js) must agree.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const data = require("../data.js");
const router = require("../route.js")(data);
const root = path.join(__dirname, "..");
const lua = ["lua5.4", "lua"].find((name) => /5\.4/.test(spawnSync(name, ["-v"], { encoding: "utf8" }).stdout || ""));

test("route.lua agrees with route.js", { skip: lua ? false : "Lua 5.4 is not installed" }, () => {
  let seed = 1;
  const random = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const pick = (list) => list[random(list.length)];
  const id = Object.fromEntries(Object.entries(data.doors.areas).map(([n, a]) => [a, Number(n)]));
  const points = [...data.doors.doors.flatMap((d) => [d.a, d.b]), ...data.doors.seats];
  const used = [0x1b1, 0x197, ...Object.values(data.segments.report_points).map((r) => r.unlock_flag).filter(Boolean)];
  const cases = [];
  for (const s of data.story) for (let i = 0; i < 60; i++) { // between missions
    const p = pick(points), bytes = new Array(96).fill(0);
    for (const n of [...s.after, ...used.filter(() => random(2))]) bytes[n >> 3] |= 1 << (n & 7);
    cases.push({ area: id[p.area], x: p.x, y: p.y, px: p.x, py: p.y, kind: "", objective: 0, flags: bytes.map((b) => b.toString(16).padStart(2, "0")).join(""), guide: pick(["route", "full"]) });
  }
  for (const [objective, m] of Object.entries(data.missions)) {
    const own = [m.pending_flag, ...(m.done_flags || []), ...(m.steps || []).flatMap((s) => [...(s.any_flag || []), s.when, ...s.places.map((p) => p.flag)])].filter(Boolean);
    for (let i = 0; i < 60; i++) {
      const p = pick(points), bytes = new Array(96).fill(0), chance = random(4);
      for (const n of [...used, ...own]) if (random(4) < chance) bytes[n >> 3] |= 1 << (n & 7);
      const near = random(3);
      cases.push({ area: id[p.area], x: p.x + (random(8) ? 0 : 3), y: p.y, px: near ? +(p.x + random(600) / 10 - 30).toFixed(1) : 0, py: near ? +(p.y + random(300) / 10 - 15).toFixed(1) : 0,
        kind: random(20) ? "mission" : "", objective: Number(objective), flags: bytes.map((b) => b.toString(16).padStart(2, "0")).join(""), guide: pick(["route", "full"]) });
    }
  }
  const input = cases.map((c) => [c.area, c.x, c.y, c.px, c.py, c.kind, c.objective, c.flags, c.guide].join("\t")).join("\n");
  const run = spawnSync(lua, ["tests/compare.lua"], { cwd: root, input, encoding: "utf8", maxBuffer: 1e8 });
  assert.equal(run.stderr, "");
  const lines = run.stdout.trim().split(/\r?\n/);
  assert.equal(lines.length, cases.length);
  const word = (key) => ({ boss_room: "BOSS ROOM", data_room: "DATA ROOM", transerver_room: "TRANSERVER" })[key] || key.replace("area:", "");
  const seen = new Set();
  cases.forEach((c, i) => {
    const r = router.navigate(c, c.guide);
    const next = r.keys.findIndex((k) => k === "next" || k === "transfer_to");
    const [status, arrow, goal, via, quiet] = lines[i].split("\t");
    seen.add(status);
    const got = { status, arrow, goal, quiet }, want = { status: r.status, arrow: r.arrow === null ? "nil" : String(r.arrow), goal: r.goal ? word(r.goal[0]) : "", quiet: String(r.keys[0] === "target_here") };
    if (next >= 0) { got.via = via; want.via = word(r.keys[next + 1]); }
    assert.deepEqual(got, want, JSON.stringify(c));
  });
  for (const s of ["route", "step", "report", "idle"]) assert.ok(seen.has(s), s + " was not covered");
});
