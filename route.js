// Route finding: turns the state from gps.lua into the next instruction.
// Output is phrase keys, never sentences; lang/*.js turns keys into words.
function createRouter(data) {
  const { doors, seats, areas } = data.doors;
  const { segments, extra_links, report_points } = data.segments;

  // Key colour by area pair, from MMHP's map (its colours are the correct ones).
  const KEYS = {
    "A-1 A-3": "yellow", "B-1 B-4": "yellow", "C-1 C-3": "yellow", "C-2 E-1": "yellow",
    "D-3 G-1": "yellow", // the locked door is inside D-3, on the way to G-1
    "J-2 J-4": "yellow", "A-4 J-1": "blue", "C-3 K-1": "red", "A-3 H-4": "purple", "H-2 L-1": "purple",
  };

  // X-1 has one elevator joining all its floors (x position in tiles).
  const ELEVATORS = { "X-1#1": 57 };
  function elevator(room, at, target) {
    if (!(room in ELEVATORS) || Math.abs(target.y - at.y) < 5) return null;
    const dx = ELEVATORS[room] - at.x;
    if (Math.abs(dx) >= 3) return [dx < 0 ? "elevator_left" : "elevator_right"];
    return [target.y < at.y ? "elevator_up" : "elevator_down"];
  }

  // Which way a point is, in degrees clockwise from up, in steps of 45; "here" when the player is at it.
  function arrowTo(at, target) {
    const dx = target.x - at.x, dy = target.y - at.y;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 3) return "here";
    return (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) * 45 + 360) % 360;
  }
  function arrow(state, room, target) {
    const at = { x: state.px || state.x, y: state.py || state.y };
    if (!elevator(room, at, target)) return arrowTo(at, target);
    const dx = ELEVATORS[room] - at.x;
    return Math.abs(dx) >= 3 ? (dx < 0 ? 270 : 90) : target.y < at.y ? 0 : 180;
  }
  // A transfer has no place to point at; an open passage only has a direction.
  const exitArrow = (state, room, exit) =>
    exit.warp ? null : exit.move ? (exit.move === "go_up" ? 0 : 180) : arrow(state, room, exit);

  const owner = {};
  for (const [room, ends] of Object.entries(segments)) for (const end of ends) owner[end] = room;
  const areaOf = (room) => room.split("#")[0];
  const pointKey = (p) => `${p.area}|${p.x.toFixed(2)}|${p.y.toFixed(2)}`;

  const roomAt = {};
  const directed = new Set(doors.map((d) => pointKey(d.a) + ">" + pointKey(d.b)));
  const exits = {};
  const addExit = (from, exit) => (exits[from] = exits[from] || []).push(exit);

  for (const d of doors) {
    const twoEntries = directed.has(pointKey(d.b) + ">" + pointKey(d.a));
    for (const [side, other] of [["a", "b"], ["b", "a"]]) {
      const here = d[side], from = owner[d.id + side], to = owner[d.id + other];
      roomAt[pointKey(here)] = from;
      const column = here.x % 16;
      // Doors with one entry have their background door on side b.
      const atEdge = (twoEntries || side === "a") && (column === 2 || column === 14);
      // The J-4 side of the J-2 door needs no key.
      const key = areaOf(from) === "J-4" ? undefined : KEYS[[areaOf(from), areaOf(to)].sort().join(" ")];
      addExit(from, { to, x: here.x, y: here.y, edge: atEdge ? (column === 2 ? "left" : "right") : null, key });
    }
  }
  for (const [upper, lower] of extra_links) {
    addExit(upper, { to: lower, move: "go_down" });
    addExit(lower, { to: upper, move: "go_up" });
  }

  const stations = Object.entries(report_points).filter(([, r]) => r.kind === "transerver");
  for (const seat of seats) {
    const near = doors.flatMap((d) => ["a", "b"].map((s) => [d[s], d.id + s]))
      .find(([p]) => p.area === seat.area && p.x >> 4 === seat.x >> 4 && Math.floor(p.y / 24) === Math.floor(seat.y / 24));
    roomAt[pointKey(seat)] = owner[near[1]];
  }

  const doorEnd = Object.fromEntries(doors.flatMap((d) => [[d.id + "a", d.a], [d.id + "b", d.b]]));
  const points = doors.flatMap((d) => [d.a, d.b]);

  // Room (segment) that holds a point: the one whose doors surround it most closely.
  function roomOf({ area, x, y }) {
    let best = null, bestDistance = Infinity;
    for (const room of Object.keys(segments)) {
      if (areaOf(room) !== area) continue;
      const ends = segments[room].map((end) => doorEnd[end]).filter(Boolean);
      if (!ends.length) continue;
      const xs = ends.map((p) => p.x), ys = ends.map((p) => p.y);
      const outside = (v, list) => Math.max(Math.min(...list) - v, v - Math.max(...list), 0);
      const distance = Math.hypot(outside(x, xs), outside(y, ys));
      if (distance < bestDistance) { best = room; bestDistance = distance; }
    }
    return best;
  }

  const flagSet = (flags, n) => ((parseInt(flags.substr((n >> 3) * 2, 2), 16) >> (n & 7)) & 1) === 1;

  function locate(state) {
    const area = areas[state.area];
    if (!area) return null;
    // In a boss room reached by a lotus the game keeps the area and arrival point of the lotus room.
    // The live position is then on another screen; bosses are nearest to their own entry point.
    if (area === "D-4" && [24, 56].includes(state.x) && [22, 46].includes(state.y) && state.px
      && (state.px >> 4 !== state.x >> 4 || Math.floor(state.py / 12) !== Math.floor(state.y / 12))) {
      const far = (p) => Math.hypot(p.x - state.px, p.y - state.py);
      return roomAt[pointKey(points.filter((p) => p.area === "Z-2").sort((p, q) => far(p) - far(q))[0])];
    }
    const exact = roomAt[pointKey({ area, x: state.x, y: state.y })];
    if (exact) return exact;
    // Not at a door, for example at a data panel after using it: take the nearest door's room.
    // Transerver and data rooms are one screen each, so there the door must be on the same screen.
    const oneScreen = area[0] === "Z";
    let best = null, bestDistance = Infinity;
    for (const p of points) {
      if (p.area !== area) continue;
      if (oneScreen && (p.x >> 4 !== state.x >> 4 || Math.floor(p.y / 24) !== Math.floor(state.y / 24))) continue;
      const distance = Math.hypot(p.x - state.x, p.y - state.y);
      if (distance < bestDistance) { best = roomAt[pointKey(p)]; bestDistance = distance; }
    }
    return best || (segments[area + "#1"] && !oneScreen ? area + "#1" : null);
  }

  // Keys the player cannot have yet: yellow comes from mission 4, purple from mission 8.
  const KEY_FLAG = { yellow: 0x1b1, purple: 0x197 };
  const missingKey = (exit, flags) => exit.key in KEY_FLAG && !flagSet(flags, KEY_FLAG[exit.key]);

  // Doors that open but are a bad way: A-3/H-4 leads through the hard middle of H-4 and needs Model FX.
  const AVOID = ["A-3 H-4"];
  const avoided = (room, exit) => AVOID.includes([areaOf(room), areaOf(exit.to)].sort().join(" "));

  // Prefers a way without missing keys and avoided doors; uses any way if there is no other.
  function findPath(start, isGoal, flags, target) {
    return search(start, isGoal, flags, target, false) || search(start, isGoal, flags, target, true);
  }

  // Letter of the lettered area a room belongs to; "Z" for transerver and data rooms.
  const letter = (room) => areaOf(room) === "Z-2" ? "D" : room[0];

  // Picks the way that enters the target's lettered area soonest, then the fewest rooms inside it.
  // A transfer counts as two rooms, so it is used only when it is really shorter.
  function search(start, isGoal, flags, target, ignoreKeys) {
    const queue = [[start, [], 0]], seen = new Set();
    const cost = (room, exit) => (letter(room) === target && letter(exit.to) === target ? 0.01 : 1) + (exit.warp ? 1 : 0);
    while (queue.length) {
      queue.sort((p, q) => p[2] - q[2]);
      const [room, path, spent] = queue.shift();
      if (seen.has(room)) continue;
      seen.add(room);
      if (isGoal(room)) return path;
      const next = [...(exits[room] || [])];
      if ((report_points[room] || {}).kind === "transerver")
        for (const [station, info] of stations)
          if (station !== room && flagSet(flags, info.unlock_flag)) next.push({ to: station, warp: info.label });
      for (const exit of next) if (!seen.has(exit.to) && (ignoreKeys || !(missingKey(exit, flags) || avoided(room, exit)))) queue.push([exit.to, [...path, exit], spent + cost(room, exit)]);
    }
    return null;
  }

  function goalReached(mission, flags) {
    if (mission.pending_flag) return !flagSet(flags, mission.pending_flag);
    return mission.done_flags.length > 0 && mission.done_flags.every((n) => flagSet(flags, n));
  }

  // The first step of the mission that is not finished; null when the mission has no known steps.
  // A step is finished by any of its any_flag, or when every place has its own flag set.
  // A step with "when" only counts while that flag is set.
  function currentStep(mission, flags) {
    const finished = (step) => step.any_flag ? step.any_flag.some((n) => flagSet(flags, n))
      : step.places.every((p) => p.flag && flagSet(flags, p.flag));
    return (mission.steps || []).find((step) => !finished(step) && (!step.when || flagSet(flags, step.when))) || null;
  }

  // In the target's room: what to do there and which way it is from the player.
  function nearestPlace(state, step, room) {
    const at = { x: state.px || state.x, y: state.py || state.y };
    const open = openPlaces(step, state.flags).filter((p) => roomOf(p) === room);
    return open.sort((p, q) => Math.hypot(p.x - at.x, p.y - at.y) - Math.hypot(q.x - at.x, q.y - at.y))[0];
  }
  function toPlace(state, near, step, room) {
    const at = { x: state.px || state.x, y: state.py || state.y };
    const ride = elevator(room, at, near);
    if (ride) return ride;
    const dx = near.x - at.x, dy = near.y - at.y, keys = ["step_" + step.kind];
    if (Math.abs(dx) >= 6) keys.push(dx < 0 ? "go_left" : "go_right");
    else if (Math.abs(dy) >= 6) keys.push(dy < 0 ? "go_up" : "go_down");
    return keys;
  }
  function openPlaces(step, flags) {
    const left = step.places.filter((p) => !p.flag || !flagSet(flags, p.flag));
    return left.length ? left : step.places;
  }

  // Name of a room as phrase keys the player understands (never "Z").
  function placeKeys(room) {
    const report = report_points[room];
    if (areaOf(room) === "Z-2") return ["boss_room"]; // the eight boss rooms reached from D-4
    return report ? [report.kind === "data" ? "data_room" : "transerver_room"] : ["area:" + areaOf(room)];
  }

  function directions(state, exit, room) {
    if (exit.warp) return ["use_transerver", "transfer_to", "area:" + exit.warp];
    if (exit.move) return [exit.move, "next", ...placeKeys(exit.to)];
    // Doors and elevators go by the live position; screen edges by the arrival point, so jumping changes nothing.
    const live = { x: state.px || state.x, y: state.py || state.y };
    const at = exit.edge && !(room in ELEVATORS) ? state : live;
    const ride = elevator(room, at, exit);
    if (ride) return ride;
    const dx = exit.x - at.x, dy = exit.y - at.y, keys = [];
    if (exit.edge) {
      keys.push("go_" + exit.edge);
      if (Math.abs(dy) >= 12) keys.push(dy < 0 ? "exit_higher" : "exit_lower");
    } else if (Math.abs(dx) < 4 && Math.abs(dy) < 6) keys.push("door_here");
    else if ((Math.abs(dx) < 6 && Math.abs(dy) >= 6) || (!state.px && Math.abs(dy) > Math.abs(dx))) keys.push(dy < 0 ? "door_up" : "door_down");
    else {
      keys.push(dx < 0 ? "door_left" : "door_right");
      // On another level both from the arrival point and now; the second limit is lower so that a jump changes nothing.
      if (Math.abs(exit.y - state.y) >= 10 && Math.abs(dy) >= 5) keys.push(dy < 0 ? "door_higher" : "door_lower");
    }
    if (areaOf(exit.to) === "Z-2") keys.push("use_lotus");
    if (missingKey(exit, state.flags)) keys.push("needs_" + exit.key);
    return [...keys, "next", ...placeKeys(exit.to)];
  }

  // Returns { status, keys, here, goal, mission, steps, arrow }; keys are spoken in order.
  // True when the rest of the way stays inside the target's lettered area, so it needs no guiding.
  // Quests can start on the wrong side of a key door in the same area; those are still guided.
  function insideTargetArea(room, path, mission) {
    const target = letter(path.length ? path[path.length - 1].to : room);
    return letter(room) === target && path.every((exit) =>
      ["Z", target].includes(letter(exit.to)) && (mission.kind === "mission" || !exit.key));
  }

  // Between missions the story sometimes sends the player somewhere. data/story.json lists when:
  // all "after" flags are set and no "until" flag is.
  const storyStep = (flags) => data.story.find((s) => s.after.every((n) => flagSet(flags, n)) && !s.until.some((n) => flagSet(flags, n)));
  function followStory(state, story, room, base) {
    const isStation = (r) => (report_points[r] || {}).kind === "transerver";
    const first = story.via && room !== story.via && (!story.area || areaOf(room)[0] !== "X");
    const isGoal = first ? (r) => r === story.via : story.area ? (r) => areaOf(r) === story.area : isStation;
    const path = findPath(room, isGoal, state.flags, null);
    if (!path) return { ...base, status: "no_route", keys: [] };
    const goal = story.area ? ["area:" + story.area] : ["transerver_room"], intro = story.intro;
    if (!path.length) return { ...base, intro, goal, status: "arrived", keys: [story.area ? "arrived" : "accept_here"] };
    return { ...base, intro, goal, steps: path.length, status: "route", keys: directions(state, path[0], room), arrow: exitArrow(state, room, path[0]) };
  }

  // guide "full" leads all the way and tells what to do there; "route" only leads into the target's area.
  function navigate(state, guide = "full") {
    if (!state || !state.flags) return { status: "waiting", keys: [] };
    const room = locate(state);
    const report = report_points[room];
    const here = room ? (report ? report.label : areaOf(room).replace("Z-2", "D-4")) : null;
    const mission = state.kind ? data.missions[state.objective] : null;
    const base = { here, hereKind: report ? report.kind : null, mission, steps: 0, goal: null, done: false, arrow: null };
    if (!state.kind) {
      const story = room && storyStep(state.flags);
      return story ? followStory(state, story, room, base) : { ...base, status: "idle", keys: [] };
    }
    if (!mission || !room) return { ...base, status: "unknown", keys: [] };

    const done = goalReached(mission, state.flags);
    base.done = done;
    const step = done ? null : currentStep(mission, state.flags);
    const stepRooms = step && openPlaces(step, state.flags).map(roomOf);
    const isGoal = done ? (r) => r in report_points : step ? (r) => stepRooms.includes(r) : (r) => mission.targets.includes(areaOf(r));
    const path = findPath(room, isGoal, state.flags, done ? null : letter(step ? stepRooms[0] : mission.targets[0]));
    if (!path) return { ...base, status: "no_route", keys: [] };
    const last = path.length ? path[path.length - 1].to : room;
    const goal = placeKeys(last);
    if (guide === "route" && !done && (path.length || step) && insideTargetArea(room, path, mission))
      return { ...base, goal, status: "step", keys: ["target_here"] };
    if (!path.length && step) {
      const near = nearestPlace(state, step, room);
      return { ...base, goal, status: "step", keys: toPlace(state, near, step, room), arrow: arrow(state, room, near) };
    }
    if (!path.length) return { ...base, goal, status: "arrived", keys: [done ? "report_here" : "arrived"] };
    return { ...base, goal, steps: path.length, status: done ? "report" : "route", keys: directions(state, path[0], room), arrow: exitArrow(state, room, path[0]) };
  }

  return { navigate, locate, exits, roomOf };
}
if (typeof module !== "undefined") module.exports = createRouter;
