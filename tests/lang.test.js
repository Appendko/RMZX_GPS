const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const packs = {};
const run = (file, tail = "") => new Function("GPS_LANG", fs.readFileSync(path.join(root, file), "utf8") + tail)((code, pack) => { packs[code] = pack; });
const languages = run("lang/languages.js", "\nreturn GPS_LANGUAGES;");
for (const code of languages) run(`lang/${code}.js`);

for (const code of languages) {
  test(`${code} is complete`, () => {
    for (const part of ["spoken", "screen"]) assert.deepEqual(Object.keys(packs[code][part]).sort(), Object.keys(packs.en[part]).sort());
    assert.match(packs[code].area, /\{area\}/);
    for (const [key, text] of Object.entries(packs.en.screen))
      assert.deepEqual(packs[code].screen[key].match(/\{\w+\}/g), text.match(/\{\w+\}/g), key);
  });
}
test("every phrase the router can use has words", () => {
  const source = fs.readFileSync(path.join(root, "route.js"), "utf8");
  for (const key of ["go_left", "go_right"]) assert.ok(packs.en.spoken[key]);
  const missions = JSON.parse(fs.readFileSync(path.join(root, "data/missions.json"), "utf8"));
  for (const m of Object.values(missions)) for (const s of m.steps || []) assert.ok(packs.en.spoken["step_" + s.kind], s.kind);
  for (const key of ["target_here", "boss_room", "elevator_left", "elevator_right", "elevator_up", "elevator_down"]) assert.ok(packs.en.spoken[key], key);
  for (const key of [...JSON.parse(fs.readFileSync(path.join(root, "data/story.json"), "utf8")).map((s) => s.intro), "accept_here"]) assert.ok(packs.en.spoken[key], key);
  for (const colour of ["yellow", "purple"]) assert.ok(packs.en.spoken["needs_" + colour]);
  for (const [, key] of source.matchAll(/"((?:go|door|exit|needs|use|transfer|data|transerver|report)_\w+|arrived|next)"/g))
    if (!["go_", "needs_", "report_points"].includes(key)) assert.ok(packs.en.spoken[key], key);
});
