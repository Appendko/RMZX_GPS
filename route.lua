-- Route finding for the arrow drawn by gps.lua. Same rules as route.js, which explains them;
-- tests/lua.test.js checks that both give the same answers. Change them together.
-- Returns createRouter(data); navigate(state, guide) gives { status, arrow, goal, via }.

local KEYS = {
  ["A-1 A-3"] = "yellow", ["B-1 B-4"] = "yellow", ["C-1 C-3"] = "yellow", ["C-2 E-1"] = "yellow",
  ["D-3 G-1"] = "yellow", ["J-2 J-4"] = "yellow", ["A-4 J-1"] = "blue", ["C-3 K-1"] = "red",
  ["A-3 H-4"] = "purple", ["H-2 L-1"] = "purple",
}
local KEY_FLAG = { yellow = 0x1b1, purple = 0x197 }
local ELEVATORS = { ["X-1#1"] = 57 }
local AVOID = { ["A-3 H-4"] = true }

local function areaOf(room) return room:match("^[^#]+") end
local function letter(room) return areaOf(room) == "Z-2" and "D" or room:sub(1, 1) end
local function pair(a, b) if b < a then a, b = b, a end return a .. " " .. b end
local function pointKey(p) return string.format("%s|%.2f|%.2f", p.area, p.x, p.y) end
local function flagSet(flags, n) return (tonumber(flags:sub((n >> 3) * 2 + 1, (n >> 3) * 2 + 2), 16) or 0) >> (n & 7) & 1 == 1 end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local function screen(v, size) return v // size end
local function contains(list, v) for _, x in ipairs(list) do if x == v then return true end end return false end
local function live(state) -- the live position, or the arrival point when it is missing
  local function pick(v, other) if v and v ~= 0 then return v end return other end
  return { x = pick(state.px, state.x), y = pick(state.py, state.y) }
end
-- The first item with the smallest value.
local function nearest(list, value)
  local best, least = nil, math.huge
  for i, item in ipairs(list) do local v = value(item) if v < least then best, least = i, v end end
  return best and list[best], least, best
end

return function(data)
  local doors, seats, areas = data.doors, data.seats, data.areas
  local segments, reports, missions = data.segments, data.reports, data.missions
  local owner, roomAt, exits, directed, doorEnd, points, report = {}, {}, {}, {}, {}, {}, {}

  for _, s in ipairs(segments) do for _, e in ipairs(s.ends) do owner[e] = s.room end end
  for _, r in ipairs(reports) do report[r.room] = r end
  for _, d in ipairs(doors) do
    directed[pointKey(d.a) .. ">" .. pointKey(d.b)] = true
    doorEnd[d.id .. "a"], doorEnd[d.id .. "b"] = d.a, d.b
    points[#points + 1] = d.a
    points[#points + 1] = d.b
  end
  local function addExit(from, exit) exits[from] = exits[from] or {} table.insert(exits[from], exit) end
  for _, d in ipairs(doors) do
    for _, side in ipairs({ { "a", "b" }, { "b", "a" } }) do
      local here, from, to = d[side[1]], owner[d.id .. side[1]], owner[d.id .. side[2]]
      roomAt[pointKey(here)] = from
      local key = areaOf(from) ~= "J-4" and KEYS[pair(areaOf(from), areaOf(to))] or nil
      addExit(from, { to = to, x = here.x, y = here.y, key = key })
    end
  end
  for _, l in ipairs(data.links) do
    addExit(l[1], { to = l[2], move = "down" })
    addExit(l[2], { to = l[1], move = "up" })
  end
  for _, seat in ipairs(seats) do
    for _, d in ipairs(doors) do
      for _, s in ipairs({ "a", "b" }) do
        local p = d[s]
        if not roomAt[pointKey(seat)] and p.area == seat.area and screen(p.x, 16) == screen(seat.x, 16) and screen(p.y, 24) == screen(seat.y, 24) then
          roomAt[pointKey(seat)] = owner[d.id .. s]
        end
      end
    end
  end

  local function roomOf(p)
    local best, least = nil, math.huge
    for _, s in ipairs(segments) do
      if areaOf(s.room) == p.area then
        local x1, x2, y1, y2 = math.huge, -math.huge, math.huge, -math.huge
        for _, e in ipairs(s.ends) do
          local d = doorEnd[e]
          if d then x1, x2, y1, y2 = math.min(x1, d.x), math.max(x2, d.x), math.min(y1, d.y), math.max(y2, d.y) end
        end
        if x1 < math.huge then
          local distance = hypot(math.max(x1 - p.x, p.x - x2, 0), math.max(y1 - p.y, p.y - y2, 0))
          if distance < least then best, least = s.room, distance end
        end
      end
    end
    return best
  end

  local function locate(state)
    local area = areas[state.area]
    if not area then return nil end
    if area == "D-4" and (state.x == 24 or state.x == 56) and (state.y == 22 or state.y == 46) and (state.px or 0) ~= 0
      and (screen(state.px, 16) ~= screen(state.x, 16) or screen(state.py, 12) ~= screen(state.y, 12)) then
      local p = nearest(points, function(q) return q.area == "Z-2" and hypot(q.x - state.px, q.y - state.py) or math.huge end)
      return roomAt[pointKey(p)]
    end
    local exact = roomAt[pointKey({ area = area, x = state.x, y = state.y })]
    if exact then return exact end
    local oneScreen = area:sub(1, 1) == "Z"
    local p = nearest(points, function(q)
      if q.area ~= area then return math.huge end
      if oneScreen and (screen(q.x, 16) ~= screen(state.x, 16) or screen(q.y, 24) ~= screen(state.y, 24)) then return math.huge end
      return hypot(q.x - state.x, q.y - state.y)
    end)
    if p then return roomAt[pointKey(p)] end
    if not oneScreen then for _, s in ipairs(segments) do if s.room == area .. "#1" then return s.room end end end
    return nil
  end

  local function arrowTo(at, target)
    local dx, dy = target.x - at.x, target.y - at.y
    if math.abs(dx) < 2 and math.abs(dy) < 3 then return "here" end
    return (math.floor(math.atan(dx, -dy) / (math.pi / 4) + 0.5) * 45 + 360) % 360
  end
  local function arrow(state, room, target)
    local at, lift = live(state), ELEVATORS[room]
    if not lift or math.abs(target.y - at.y) < 5 then return arrowTo(at, target) end
    local dx = lift - at.x
    if math.abs(dx) >= 3 then return dx < 0 and 270 or 90 end
    return target.y < at.y and 0 or 180
  end
  local function exitArrow(state, room, exit)
    if exit.warp then return nil end
    if exit.move then return exit.move == "up" and 0 or 180 end
    return arrow(state, room, exit)
  end

  local function search(start, isGoal, flags, target, ignoreKeys)
    local queue, seen = { { room = start, spent = 0 } }, {}
    while #queue > 0 do
      local at, _, i = nearest(queue, function(q) return q.spent end)
      table.remove(queue, i)
      local room = at.room
      if not seen[room] then
        seen[room] = true
        if isGoal(room) then
          local path = {}
          while at.exit do table.insert(path, 1, at.exit) at = at.before end
          return path
        end
        local function add(exit)
          if seen[exit.to] then return end
          local closed = exit.key and KEY_FLAG[exit.key] and not flagSet(flags, KEY_FLAG[exit.key])
          if not ignoreKeys and (closed or AVOID[pair(areaOf(room), areaOf(exit.to))]) then return end
          local cost = (letter(room) == target and letter(exit.to) == target and 0.01 or 1) + (exit.warp and 1 or 0)
          queue[#queue + 1] = { room = exit.to, exit = exit, before = at, spent = at.spent + cost }
        end
        for _, exit in ipairs(exits[room] or {}) do add(exit) end
        if report[room] and report[room].kind == "transerver" then
          for _, r in ipairs(reports) do
            if r.kind == "transerver" and r.room ~= room and flagSet(flags, r.unlock_flag) then add({ to = r.room, warp = r.label }) end
          end
        end
      end
    end
    return nil
  end

  local function goalReached(mission, flags)
    if mission.pending_flag then return not flagSet(flags, mission.pending_flag) end
    for _, n in ipairs(mission.done_flags) do if not flagSet(flags, n) then return false end end
    return #mission.done_flags > 0
  end
  local function currentStep(mission, flags)
    for _, step in ipairs(mission.steps or {}) do
      local finished
      if step.any_flag then
        finished = false
        for _, n in ipairs(step.any_flag) do finished = finished or flagSet(flags, n) end
      else
        finished = true
        for _, p in ipairs(step.places) do finished = finished and p.flag ~= nil and flagSet(flags, p.flag) end
      end
      if not finished and (not step.when or flagSet(flags, step.when)) then return step end
    end
    return nil
  end
  local function openPlaces(step, flags)
    local left = {}
    for _, p in ipairs(step.places) do if not p.flag or not flagSet(flags, p.flag) then left[#left + 1] = p end end
    return #left > 0 and left or step.places
  end

  local function name(room)
    if areaOf(room) == "Z-2" then return "BOSS ROOM" end
    if report[room] then return report[room].kind == "data" and "DATA ROOM" or "TRANSERVER" end
    return areaOf(room)
  end

  -- Between missions: where the story sends the player (data/story.json), as in route.js.
  local function storyStep(flags)
    for _, s in ipairs(data.story) do
      local on = true
      for _, n in ipairs(s.after) do on = on and flagSet(flags, n) end
      for _, n in ipairs(s["until"]) do on = on and not flagSet(flags, n) end
      if on then return s end
    end
  end
  local function followStory(state, story, room)
    local first = story.via and room ~= story.via and not (story.area and areaOf(room):sub(1, 1) == "X")
    local function isGoal(r)
      if first then return r == story.via end
      if story.area then return areaOf(r) == story.area end
      return report[r] ~= nil and report[r].kind == "transerver"
    end
    local path = search(room, isGoal, state.flags, nil, false) or search(room, isGoal, state.flags, nil, true)
    if not path then return { status = "no_route" } end
    local goal = story.area or "TRANSERVER"
    if #path == 0 then return { status = "arrived", goal = goal } end
    return { status = "route", goal = goal, arrow = exitArrow(state, room, path[1]), via = path[1].warp or name(path[1].to), warp = path[1].warp ~= nil }
  end

  local function navigate(state, guide)
    if not state or not state.flags then return { status = "waiting" } end
    local room, mission = locate(state), missions[state.objective]
    if state.kind == "" then
      local story = room and storyStep(state.flags)
      return story and followStory(state, story, room) or { status = "idle" }
    end
    if not mission or not room then return { status = "unknown" } end
    local done = goalReached(mission, state.flags)
    local step = not done and currentStep(mission, state.flags) or nil
    local stepRooms = {}
    if step then for _, p in ipairs(openPlaces(step, state.flags)) do stepRooms[#stepRooms + 1] = roomOf(p) end end
    local function isGoal(r)
      if done then return report[r] ~= nil end
      if step then return contains(stepRooms, r) end
      return contains(mission.targets, areaOf(r))
    end
    local target = not done and letter(step and stepRooms[1] or mission.targets[1]) or nil
    local path = search(room, isGoal, state.flags, target, false) or search(room, isGoal, state.flags, target, true)
    if not path then return { status = "no_route" } end
    local last = #path > 0 and path[#path].to or room
    if guide ~= "full" and not done and (#path > 0 or step) then
      local to = letter(last)
      local inside = letter(room) == to
      for _, exit in ipairs(path) do
        local l = letter(exit.to)
        inside = inside and (l == "Z" or l == to) and (mission.kind == "mission" or not exit.key)
      end
      if inside then return { status = "step", goal = name(last), quiet = true } end
    end
    if #path == 0 and step then
      local at, open = live(state), {}
      for _, p in ipairs(openPlaces(step, state.flags)) do if roomOf(p) == room then open[#open + 1] = p end end
      local near = nearest(open, function(p) return hypot(p.x - at.x, p.y - at.y) end)
      return { status = "step", goal = name(last), arrow = arrow(state, room, near) }
    end
    if #path == 0 then return { status = "arrived", goal = name(last), report = done } end
    return { status = done and "report" or "route", goal = name(last), arrow = exitArrow(state, room, path[1]),
      via = path[1].warp or name(path[1].to), warp = path[1].warp ~= nil }
  end

  return { navigate = navigate, locate = locate }
end
