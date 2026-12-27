const test = require("node:test");
const assert = require("node:assert");
const data = require("../data.js");
const router = require("../route.js")(data);

const id = (label) => Number(Object.entries(data.doors.areas).find(([, a]) => a === label)[0]);
function state(area, x, y, mission, flags = []) {
  const bytes = new Array(96).fill(0);
  for (const n of flags) bytes[n >> 3] |= 1 << (n & 7);
  const objective = Object.keys(data.missions).find((k) => data.missions[k].number === mission);
  return { area: id(area), label: id(area), x, y, kind: mission ? "mission" : "", objective: Number(objective || 0),
    flags: bytes.map((b) => b.toString(16).padStart(2, "0")).join("") };
}
const keys = (...args) => router.navigate(state(...args)).keys;
const plain = (...args) => router.navigate(state(...args), "route");

test("real walk: data room between C-2 and D-1", () => {
  assert.equal(router.locate(state("Z-1", 30, 70)), "Z-1#14");
  assert.equal(router.locate(state("C-2", 251, 58)), "C-2#1");
});
test("at the data panel, after reporting mission 3 and taking mission 2", () => {
  const now = router.navigate(state("Z-1", 24, 68.999755859375, 2));
  assert.equal(router.locate(state("Z-1", 24, 68.999755859375)), "Z-1#14");
  assert.equal(now.status, "route");
});
test("beside a door on the same level: left or right, not above or below", () => {
  const at = (px) => router.navigate({ ...state("X-1", 40, 70, 16, [0x2df]), px, py: 70 }).keys[0];
  assert.deepEqual([35, 36, 40, 44, 45].map(at), ["door_right", "door_right", "door_here", "door_left", "door_left"]);
});
test("title screen and demos are silent", () => assert.deepEqual(router.navigate(null), { status: "waiting", keys: [] }));
test("arrived in the target area", () => assert.deepEqual(keys("C-2", 251, 58, 24, [0x2a0]), ["arrived"]));
test("mission 2: item first, then back to the boss", () => {
  assert.deepEqual(keys("B-2", 257, 46, 2), ["step_item", "go_left"]);
  assert.deepEqual(keys("B-2", 257, 46, 2, [0x29a]), ["step_boss", "go_left"]);
  const atItem = { ...state("B-2", 257, 46, 2, [0x29a]), px: 137, py: 42 };
  assert.deepEqual(router.navigate(atItem).keys, ["step_boss", "go_right"]);
  const boss = { ...atItem, px: 230, py: 46 };
  assert.deepEqual(router.navigate(boss).keys, ["step_boss"]);
  assert.equal(router.navigate(state("B-2", 257, 46, 2, [0x29a, 0x1b0])).status, "report");
});
test("mission 10: the disk is on the floor after the boss", () => {
  const at = (px, ...f) => router.navigate({ ...state("J-5", 24, 47, 10, f), px, py: 47 });
  assert.deepEqual(at(34).keys, ["step_boss", "go_right"]);
  assert.deepEqual(at(35, 0x191, 0x199).keys, ["step_item", "go_right"]);
  assert.equal(at(45, 0x191, 0x199, 0x2b6).status, "report");
});
test("mission 3: guardians in order, the last one in C-2", () => {
  const goal = (...f) => router.navigate(state("C-2", 251, 58, 3, f));
  assert.deepEqual(goal().goal, ["area:C-1"]);
  assert.deepEqual(goal(0x9a, 0x9b, 0x9c).goal, ["area:C-1"]);
  assert.equal(goal(0x9a, 0x9b, 0x9c, 0x9d).status, "step");
  assert.deepEqual(goal(0x9a, 0x9b, 0x9c, 0x9d, 0x9f).keys, ["step_talk"]);
});
test("mission 8 avoids the purple door until the purple key is earned", () => {
  const first = (flags) => router.navigate(state("A-3", 18, 58, 8, flags)).keys;
  assert.ok(first([0x1b1]).includes("area:H-1"));
  const steps = (mission, flags) => router.navigate(state("H-1", 18, 58, mission, flags));
  assert.ok(!steps(8, [0x1b1]).keys.includes("needs_purple"));
});
test("mission 3: the fourth guardian needs human form, and is reset in C-1 if he ran away", () => {
  const door = (x, y) => data.doors.doors.flatMap((d) => [d.a, d.b]).find((p) => p.area === "C-1" && Math.abs(p.x - x) < 1 && Math.abs(p.y - y) < 1);
  const go = (p, ...f) => router.navigate(state("C-1", p.x, p.y, 3, [0x9a, 0x9b, 0x9c, ...f])).keys;
  assert.deepEqual(go(door(466, 44)), ["step_talk_human", "go_right"]);
  assert.deepEqual(go(door(256, 56)), ["door_here", "next", "area:C-1"]);
  assert.deepEqual(go(door(256, 56), 0x9e), ["step_reach"]);
  assert.ok(!go(door(256, 56), 0x9e, 0x9d).includes("step_reach"));
});
test("mission 13: X-2, then the fight in X-1, then the boss in X-3", () => {
  const goal = (...f) => router.navigate(state("X-1", 40, 70, 13, f)).goal;
  assert.deepEqual(goal(0xd4), ["area:X-2"]);
  assert.deepEqual(goal(0xd4, 0xd5), ["area:X-1"]);
  assert.deepEqual(goal(0xd4, 0xd5, 0xd6), ["area:X-3"]);
});
test("D-4 boss rooms: the game still says D-4 there", () => {
  // Values seen in the emulator after using each lotus: arrival point, then the live position.
  const at = (x, y, px, py, ...f) => router.navigate({ ...state("D-4", x, y, 16, f), px, py }).keys;
  for (const [x, y, px, py] of [[24, 22, 19, 33], [24, 22, 19, 202], [56, 22, 27, 81], [24, 46, 19, 118]])
    assert.deepEqual(at(x, y, px, py), ["step_boss"]);
  assert.deepEqual(at(24, 22, 24, 21), ["go_left", "use_lotus", "next", "boss_room"]);
  assert.deepEqual(at(24, 22, 24, 21, 0x19c), ["go_right", "use_lotus", "next", "boss_room"]);
});
test("directions only: leads into the target area, then stays quiet", () => {
  for (const [area, x, y] of [["L-1", 18, 47], ["L-2", 18, 47]]) assert.deepEqual(plain(area, x, y, 12).keys, ["target_here"]);
  for (const n of [8, 10, 12, 14]) for (const area of ["A-1", "A-2"]) {
    const d = data.doors.doors.flatMap((e) => [e.a, e.b]).find((p) => p.area === area);
    const all = [d.area, d.x, d.y, n, n === 8 ? [0x1b1] : [0x1b1, 0x197]]; // 0x197: purple key, and mission 8 done
    assert.equal(plain(...all).status, "route");
    assert.deepEqual(plain(...all).keys, keys(...all));
  }
  for (const flags of [[], [0x29a]]) assert.deepEqual(plain("B-2", 257, 46, 2, flags).keys, ["target_here"]);
  assert.deepEqual(plain("I-3", 21, 58, 9).keys, ["target_here"]);
  assert.deepEqual(plain("X-1", 18, 70, 13, [0xd4, 0xd5]).keys, ["target_here"]);
  assert.deepEqual(plain("X-1", 18, 70, 13, [0xd4, 0xd5, 0xd6]).keys, ["target_here"]);
  assert.equal(plain("B-2", 257, 46, 2, [0x29a, 0x1b0]).status, "report");
  for (const m of Object.values(data.missions)) for (const d of data.doors.doors)
    assert.ok(!plain(d.a.area, d.a.x, d.a.y, m.number).keys.some((k) => k.startsWith("step_")));
});
test("from the H-4 data room to area L, also when the L-4 transerver is unlocked", () => {
  const p = data.doors.doors.flatMap((d) => [d.a, d.b]).find((e) => e.area === "H-4" && Math.abs(e.x - 69) < 1);
  for (const extra of [[], [741, 732]])
    assert.ok(plain("H-4", p.x, p.y, 12, [0x1b1, 0x197, ...extra]).keys.includes("area:H-3"));
  assert.ok(plain("A-2", 18, 57, 12, [0x1b1, 0x197, 741, 732]).keys.includes("transerver_room"));
});
test("a key is mentioned only while it is missing", () => {
  const purple = (...f) => keys("H-2", 94, 44, 12, f);
  assert.ok(purple(0x1b1).includes("needs_purple"));
  assert.ok(!purple(0x1b1, 0x197).includes("needs_purple"));
});
test("the A-3/H-4 door is never used, even with the purple key", () => {
  assert.ok(plain("A-3", 18, 58, 8, [0x1b1]).keys.includes("area:H-1"));
  for (const m of Object.values(data.missions)) for (const d of data.doors.doors) for (const p of [d.a, d.b]) {
    if (!["A-3", "H-4"].includes(p.area)) continue;
    const next = plain(p.area, p.x, p.y, m.number, [0x1b1, 0x197]).keys;
    assert.ok(!next.includes(p.area === "A-3" ? "area:H-4" : "area:A-3"), `mission ${m.number}`);
  }
});
test("doors are described from where the player is now, not from where they came in", () => {
  const b2 = (px, py) => router.navigate({ ...state("B-2", 18, 58, 2, [0x1ac, 732, 0x297, 0x1b0]), px, py }, "route").keys[0];
  assert.equal(b2(20, 58), "door_right");
  assert.equal(b2(235, 46), "door_left"); // after the boss
  assert.equal(b2(122, 58), "door_here");
  const a2 = (px, py) => router.navigate({ ...state("A-2", 292, 58, 2, [0x1ac, 732]), px, py }, "route").keys[0];
  assert.equal(a2(294, 58), "door_right");
  assert.equal(a2(322, 58), "door_up"); // the B-1 door is above, C-1 is further right
  assert.equal(a2(350, 58), "door_left");
});
test("arrow: 8 directions to the next door, from the live position", () => {
  const at = (area, x, y, n, f, px, py, guide = "route") => router.navigate({ ...state(area, x, y, n, f), px, py }, guide).arrow;
  const a2 = (px, py) => at("A-2", 292, 58, 2, [0x1ac, 732], px, py); // B-1 door at (323, 43)
  assert.deepEqual([[294, 58], [322, 58], [336, 57], [350, 43], [335, 31], [323, 20], [310, 30], [300, 43], [323, 43]].map((p) => a2(...p)),
    [45, 0, 315, 270, 225, 180, 135, 90, "here"]);
  assert.equal(at("B-1", 18, 55, 2, [0x1ac], 20, 55), null); // in the target area
  assert.equal(at("B-1", 18, 55, 2, [0x1ac], 60, 56, "full"), 90); // item
  assert.equal(at("X-1", 18, 70, 13, [0xd4, 0xd5], 20, 69, "full"), 90); // elevator
  assert.equal(at("X-1", 18, 70, 13, [0xd4, 0xd5], 57.6, 69, "full"), 0);
});
test("a door on another level is announced: A-2 to B-1 over the hill, not along the ground to C-1", () => {
  const a2 = (n, px, py) => router.navigate({ ...state("A-2", 292, 58, n, [0x1ac, 0x1b0, 732]), px, py }, "route").keys.slice(0, 2);
  const b = (px, py) => router.navigate({ ...state("A-2", 292, 58, 2, [0x1ac, 732]), px, py }, "route").keys.slice(0, 2);
  assert.deepEqual(b(294, 58), ["door_right", "door_higher"]);
  assert.deepEqual(b(294, 53), ["door_right", "door_higher"]); // a jump changes nothing
  assert.deepEqual(b(310, 45), ["door_right", "next"]); // already up the hill
  assert.deepEqual(a2(3, 294, 58), ["door_right", "next"]); // C-1 is on the ground
  // B-1: the B-3 door is on the scaffolding, a side room's door is on the ground before it
  assert.deepEqual(keys("B-1", 18, 55, 6, [0x1b1]).slice(0, 2), ["door_right", "door_higher"]);
  assert.deepEqual(router.navigate({ ...state("A-1", 398, 69, 8, [0x1b1]), px: 380, py: 69 }, "route").keys.slice(0, 2), ["door_right", "door_higher"]);
});
test("X-1: the elevator joins the floors", () => {
  const go = (px, py, ...f) => router.navigate({ ...state("X-1", 18, 70, 13, [0xd4, 0xd5, ...f]), px, py }).keys;
  assert.deepEqual(go(20, 69), ["elevator_right"]);
  assert.deepEqual(go(80, 69), ["elevator_left"]);
  assert.deepEqual(go(57.6, 69), ["elevator_up"]);
  assert.deepEqual(go(57.6, 43), ["step_boss", "go_left"]);
  assert.deepEqual(go(42, 44, 0xd6), ["elevator_right"]);
  assert.deepEqual(go(57.6, 60, 0xd6), ["elevator_down"]);
  assert.deepEqual(go(57.6, 92, 0xd6), ["go_right", "next", "area:X-3"]);
});
test("mission 9: break the machine in I-3", () => {
  const at = { ...state("I-3", 21, 58, 9), px: 100, py: 58 };
  assert.deepEqual(router.navigate(at).keys, ["step_break", "go_right"]);
  assert.equal(router.navigate({ ...at, px: 120, py: 58 }).arrow, "here"); // broken there with the Z-Saber in a test
});
test("mission 16: all eight bosses, then the last one in D-5", () => {
  const all = [0x19c, 0x19d, 0x19e, 0x19f, 0x1a0, 0x1a1, 0x1a2, 0x1a3];
  const at = (area, x, y, f) => router.navigate(state(area, x, y, 16, f));
  assert.deepEqual(at("D-4", 18, 22, []).goal, ["boss_room"]);
  assert.deepEqual(at("D-4", 18, 22, []).keys, ["go_left", "use_lotus", "next", "boss_room"]);
  assert.deepEqual(at("D-4", 18, 22, [0x19c]).keys, ["go_right", "use_lotus", "next", "boss_room"]);
  assert.equal(at("Z-2", 19, 34, []).here, "D-4");
  assert.deepEqual(at("Z-2", 19, 34, []).keys, ["step_boss"]);
  assert.deepEqual(at("D-4", 18, 22, all.slice(1)).goal, ["boss_room"]);
  assert.deepEqual(at("D-4", 18, 22, all).goal, ["area:D-5"]);
});
test("every step place is in a known room", () => {
  for (const m of Object.values(data.missions)) for (const s of m.steps || []) for (const p of s.places) {
    const room = router.roomOf(p);
    assert.ok(room && room.startsWith(p.area + "#"), `mission ${m.number} ${p.area}`);
  }
});
test("screen edge", () => assert.deepEqual(keys("L-1", 18, 47, 12), ["go_right", "next", "area:L-2"]));
test("locked background door above", () => assert.deepEqual(keys("A-1", 398, 69, 8), ["door_up", "needs_yellow", "next", "area:A-3"]));
test("key colours follow MMHP_Map", () => {
  const colour = (from, to) => router.exits[from + "#1"].filter((e) => e.to.startsWith(to + "#")).map((e) => e.key);
  const all = { "A-1 A-3": "yellow", "A-3 H-4": "purple", "A-4 J-1": "blue", "B-1 B-4": "yellow", "A-3 H-1": undefined, "A-4 M-1": undefined };
  for (const [pair, want] of Object.entries(all)) {
    const got = colour(...pair.split(" "));
    assert.ok(got.length && got.every((k) => k === want), pair);
  }
  const used = {};
  for (const [room, exits] of Object.entries(router.exits)) for (const e of exits) if (e.key) used[[room, e.to].map((r) => r.split("#")[0]).join(" ")] = e.key;
  assert.deepEqual(used, {
    "A-1 A-3": "yellow", "A-3 A-1": "yellow", "B-1 B-4": "yellow", "B-4 B-1": "yellow", "C-1 C-3": "yellow", "C-3 C-1": "yellow",
    "C-2 E-1": "yellow", "E-1 C-2": "yellow", "D-3 G-1": "yellow", "G-1 D-3": "yellow", "J-2 J-4": "yellow",
    "A-4 J-1": "blue", "J-1 A-4": "blue", "C-3 K-1": "red", "K-1 C-3": "red",
    "A-3 H-4": "purple", "H-4 A-3": "purple", "H-2 L-1": "purple", "L-1 H-2": "purple",
  });
});
test("background door on the right", () => assert.deepEqual(keys("A-4", 18, 45, 14), ["door_right", "door_higher", "next", "area:M-1"]));
test("shaft from K-2 to K-3", () => assert.deepEqual(keys("K-2", 18, 57, 11), ["go_down", "next", "area:K-3"]));
test("warp only to unlocked transervers", () => {
  assert.deepEqual(keys("Z-1", 24, 21, 5, [0x2e0]), ["use_transerver", "transfer_to", "area:E-7"]);
  assert.notEqual(keys("Z-1", 24, 21, 5)[0], "use_transerver");
});
test("finished goal leads to a report point, data rooms included", () => {
  const near = router.navigate(state("C-2", 251, 58, 8, [0x197]));
  assert.equal(near.status, "report");
  assert.deepEqual(near.keys, ["door_here", "next", "data_room"]);
  assert.deepEqual(keys("Z-1", 18, 70, 8, [0x197]), ["report_here"]);
});
test("letter quest counts as delivered when its flag clears", () => {
  assert.equal(router.navigate(state("B-1", 18, 55, 24, [0x2a0])).status, "route");
  assert.equal(router.navigate(state("B-1", 18, 55, 24)).status, "report");
});
test("no mission, unknown room, no data", () => {
  assert.equal(router.navigate(state("A-1", 54, 70, 0)).status, "idle");
  assert.equal(router.navigate({ ...state("A-1", 54, 70, 8), area: 0 }).status, "unknown");
  assert.equal(router.navigate(null).status, "waiting");
});
test("following the instructions always reaches every mission target", () => {
  const flags = Array.from({ length: 13 }, (_, i) => 0x2dc + i);
  for (const m of Object.values(data.missions)) {
    const extra = m.pending_flag ? [m.pending_flag] : [];
    for (const d of data.doors.doors) for (const side of ["a", "b"]) {
      const r = router.navigate(state(d[side].area, d[side].x, d[side].y, m.number, [...flags, ...extra]));
      assert.ok(["route", "arrived", "step"].includes(r.status), `mission ${m.number} from ${d.id}${side}: ${r.status}`);
      assert.ok(!r.keys.some((k) => k.includes("Z-")));
    }
  }
});
// Captured in a scratch emulator, before and after really beating each boss.
test("13 bosses, beaten in the game: the GPS switches to reporting", () => {
  for (const { mission, before, after } of require("./bosses.json")) {
    assert.deepEqual(router.navigate(before).keys[0], "step_boss", `mission ${mission}`);
    // After missions 13 and 15 the game goes to the base and closes the mission by itself.
    const status = [13, 15].includes(mission) ? "idle" : "report";
    assert.equal(router.navigate(after).status, status, `mission ${mission}`);
    assert.equal(router.navigate(after, "route").status, status, `mission ${mission}`);
  }
});
test("all 24 quests, as accepted in the game's own menu at the Guardian Base", () => {
  const quests = require("./quests.json");
  assert.deepEqual(quests.map((q) => q.number), Array.from({ length: 24 }, (_, i) => i + 17));
  for (const q of quests) {
    const m = data.missions[q.objective], name = "quest " + q.number;
    assert.equal(m.number, q.number, name);
    assert.ok(q.bits & 4 && !(q.bits & 2), name);
    const now = router.navigate({ ...q, kind: "quest" }, "route");
    assert.equal(now.status, "route", name);
    assert.ok(m.targets.some((t) => now.goal[0] === "area:" + t), name + " goes to " + now.goal);
    const bytes = q.flags.match(/../g).map((b) => parseInt(b, 16));
    for (const f of m.done_flags || []) bytes[f >> 3] |= 1 << (f & 7);
    if (m.pending_flag) bytes[m.pending_flag >> 3] &= ~(1 << (m.pending_flag & 7));
    const done = router.navigate({ ...q, kind: "quest", flags: bytes.map((b) => b.toString(16).padStart(2, "0")).join("") }, "route");
    assert.ok(done.keys.includes("report_here"), name);
  }
});
// Every flag and place here was seen in a scratch emulator: the client takes the item and the quest is done.
test("quests with an item: get it, bring it to the client, then report", () => {
  const quests = require("./quests.json");
  const cases = [
    [17, [0x29c], "C-2", 116, 57.5], [23, [0x29e], "C-2", 221.5, 55.5], [31, [0x2a7], "C-1", 403.5, 94.5], [32, [0x2a8], "C-1", 73.5, 56.5],
    [33, [0x2a9], "X-1", 50.5, 69.5], [35, [0x2ab, 0x2ac, 0x2ad, 0x2ae, 0x2af], "X-1", 34.5, 69.5],
    [37, [0x2b0], "X-1", 183.5, 45.5], [38, [0x2b2], "X-1", 79, 59.5], [39, [0x2b1], "X-1", 183.5, 45.5], [40, [0x2b3], "X-1", 79, 59.5],
  ];
  const withFlags = (q, on) => {
    const bytes = q.flags.match(/../g).map((b) => parseInt(b, 16));
    for (const f of on) bytes[f >> 3] |= 1 << (f & 7);
    return { ...q, kind: "quest", flags: bytes.map((b) => b.toString(16).padStart(2, "0")).join("") };
  };
  for (const [number, items, area, px, py] of cases) {
    const q = quests.find((x) => x.number === number), m = data.missions[q.objective], name = "quest " + number;
    const at = { area: Number(Object.keys(data.doors.areas).find((k) => data.doors.areas[k] === area)), x: px, y: py, px, py };
    const goal = (on) => router.navigate({ ...withFlags(q, on), area: 1, x: 398, y: 69, px: 0, py: 0 }).goal;
    const wanted = (on) => m.targets.some((t) => goal(on)[0] === "area:" + t);
    assert.ok(wanted([]), name);
    assert.ok(items.length === 1 || wanted(items.slice(1)), name + " with one item missing");
    assert.deepEqual(goal(items), ["area:" + area], name);
    const there = router.navigate({ ...withFlags(q, items), ...at });
    assert.deepEqual([there.keys, there.arrow], [["step_talk_human"], "here"], name);
    assert.equal(router.navigate({ ...withFlags(q, [...items, ...m.done_flags]), ...at }).status, "report", name);
  }
});
test("quest items are where the game puts them", () => {
  const place = (n) => Object.values(data.missions).find((m) => m.number === n).steps[0].places[0];
  assert.deepEqual(place(33), { area: "K-1", x: 214, y: 38.5 });
  assert.deepEqual(place(23), { area: "A-2", x: 63.5, y: 53.5 }); // the bird; the mushroom further right is the wrong thing
});

test("between missions: where the story sends the player", () => {
  const at = (area, x, y, flags) => plain(area, x, y, 0, flags);
  const afterC = [0x97, 0xa0, 0x2dc, 0x2dd, 0x2e8];
  // After missions B and C: from the data room on through D-1 to D-2's transerver, then to the base.
  const first = at("Z-1", 30, 70, afterC);
  assert.deepEqual([first.intro, first.goal, first.keys.slice(-2)], ["story_base", ["area:X-2"], ["next", "area:D-1"]]);
  assert.deepEqual(at("Z-1", 18, 94, [...afterC, 0x2df]).keys, ["use_transerver", "transfer_to", "area:X-1"]);
  assert.equal(at("X-1", 40, 70, afterC).keys.at(-1), "area:X-2");
  assert.equal(at("X-2", 46, 32, afterC).status, "arrived");
  assert.equal(at("Z-1", 30, 70, [0x97, 0x2dc]).status, "idle"); // only one of the two
  assert.equal(at("Z-1", 30, 70, [...afterC, 0xa9]).status, "idle"); // mission 4 is over: free choice
  const six = [0x97, 0xa0, 0xa9, 0xc2, 0xc7, 0xca, 0xcd, 0xd1, 0x2dc, 0x2dd, 0x2df, 0x2e5, 0x2e8];
  assert.deepEqual([at("Z-1", 18, 94, six).intro, at("Z-1", 18, 94, six).keys.at(-1)], ["story_base", "area:X-1"]);
  assert.deepEqual(at("Z-1", 18, 94, [...six, 0xd9]).keys, ["accept_here"]); // M
  assert.deepEqual(at("Z-1", 18, 94, [...six, 0xd9, 0xdb]).keys, ["accept_here"]); // O
  assert.deepEqual(at("Z-1", 18, 358, [...six, 0xdb, 0xde]).keys, ["use_transerver", "transfer_to", "area:D-2"]); // the last one starts at D-2
  assert.deepEqual(at("Z-1", 18, 94, [...six, 0xdb, 0xde]).keys, ["accept_here"]);
});
