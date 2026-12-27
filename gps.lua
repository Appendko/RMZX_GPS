-- Rockman ZX (Japan) and Mega Man ZX (USA), BizHawk 2.11. Draws an arrow on the DS bottom screen and writes state.js for index.html.
-- Addresses are explained in docs/ram-map.md.

-- Settings
local DRAW_ARROW = true      -- false: only write state.js for the page
local GUIDE = "route"        -- "route": only to the mission's area. "full": also inside it
local ARROW_X, ARROW_Y = 236, 172 -- middle of the arrow on the bottom screen (0-255, 0-191)
local ARROW_SIZE = 13        -- from the middle to the tip

local OUT = "state.js" -- BizHawk runs a script inside the script's own folder
local RAM = "Main RAM"
local SETTLE_FRAMES = 5 -- the game updates area and position on different frames
-- By game code. "mode" is the game mode in play; the title screen and its demos use another value.
-- In the US version everything the GPS reads is 0x400 further on.
local VERSIONS = { ARZJ = { mode = 0x0204B4AD, shift = 0 }, ARZE = { mode = 0x0204BD65, shift = 0x400 } }
local HEADER = 0x3FFE0C -- the game code, copied from the cartridge
local ORANGE, DARK = 0xFFFFB547, 0xFF06131F

local shift, warned = 0, false
local function u8(address) return memory.readbyte(address + shift, RAM) end
local function u32(address) return memory.read_u32_le(address + shift, RAM) end

local function gameCode()
  local c = {}
  for i = 0, 3 do c[i + 1] = string.char(memory.readbyte(HEADER + i, RAM)) end
  return table.concat(c)
end

local function player() -- live position in tiles
  return u32(0x14F764) / 4096, u32(0x14F768) / 4096
end

-- Everything except the live position; nil on the title screen and in its demos.
local function read()
  local version = VERSIONS[gameCode()]
  if not version then
    if not warned and emu.framecount() > 600 then
      warned = true
      print("ZX GPS: this is not the Japanese or US version of the game.")
    end
    return nil
  end
  shift = version.shift
  if u32(0x14FCF4) ~= version.mode then return nil end
  local active = u8(0x10422B)
  local flags = {}
  for i = 0, 95 do flags[#flags + 1] = string.format("%02x", u8(0x1041CC + i)) end
  return {
    area = u8(0x14F864), label = u8(0x14F868),
    x = u32(0x14F85C) / 4096, y = u32(0x14F860) / 4096,
    kind = (active & 2 ~= 0) and "mission" or (active & 4 ~= 0) and "quest" or "",
    objective = u32(0x1042AC), flags = table.concat(flags),
  }
end

local function text(s) -- the part of state.js after the live position; also used to notice changes
  if not s then return "null" end
  return string.format('area:%d, label:%d, x:%.15g, y:%.15g, kind:"%s", objective:%d, flags:"%s"}',
    s.area, s.label, s.x, s.y, s.kind, s.objective, s.flags)
end

-- Top left corner of the bottom screen in the picture; nil when it is not shown or is rotated.
local function bottomScreen()
  if nds.getscreenrotation() ~= "Rotate0" then return nil end
  local layout, swapped = nds.getscreenlayout(), nds.getscreeninvert()
  if layout == "Natural" or layout == "Vertical" then return 0, swapped and 0 or 192 + nds.getscreengap() end
  if layout == "Horizontal" then return swapped and 0 or 256, 0 end
  if layout == "Hybrid" then return 512, 192 end -- the small pictures do not swap
  if layout == "Bottom" then return 0, 0 end
  return nil
end

local SHAPE = { { 0, -1 }, { 0.9, 0 }, { 0.35, 0 }, { 0.35, 1 }, { -0.35, 1 }, { -0.35, 0 }, { -0.9, 0 } }
local function draw(r, left, top)
  local cx, cy, size = left + ARROW_X, top + ARROW_Y, ARROW_SIZE
  local ring, hole = size * 2 // 3, size // 3
  if r.arrow == "here" then
    gui.drawEllipse(cx - ring, cy - ring, ring * 2, ring * 2, DARK, ORANGE)
    gui.drawEllipse(cx - hole, cy - hole, hole * 2, hole * 2, DARK, DARK)
  elseif r.arrow then
    local a, points = math.rad(r.arrow), {}
    for _, p in ipairs(SHAPE) do
      points[#points + 1] = { math.floor(cx + size * (p[1] * math.cos(a) - p[2] * math.sin(a)) + 0.5),
        math.floor(cy + size * (p[1] * math.sin(a) + p[2] * math.cos(a)) + 0.5) }
    end
    gui.drawPolygon(points, 0, 0, DARK, ORANGE)
  end
end

local navigate
if DRAW_ARROW then
  local ok, router = pcall(function() return dofile("route.lua")(dofile("data.lua")) end)
  if ok then navigate = router.navigate else print("No arrow: " .. tostring(router)) end
end

local written, previous, stable = nil, nil, 0
local wx, wy = 0, 0 -- live position when last written
local settled, result, asked = nil, nil, nil
local left, top
while true do
  local state = read()
  local now = text(state)
  -- 0 in story scenes, conversations and fades: the player cannot move, so keep the last instruction
  local scene = state and u8(0x14F269) == 0
  local px, py = player()
  stable = now == previous and stable + 1 or 0
  previous = now
  if stable >= SETTLE_FRAMES and not scene then
    local moved = state and math.abs(px - wx) + math.abs(py - wy) >= 0.25
    if now ~= written or (moved and emu.framecount() % 3 == 0) then
      local file = io.open(OUT, "w")
      if file then
        file:write("window.GPS_STATE = ", state and string.format("{px:%.1f, py:%.1f, ", px, py) or "", now, ";\n")
        file:close()
        written, wx, wy = now, px, py
      end
    end
    settled = state
  end
  -- The arrow follows the live position on every frame, also while other values are still settling.
  if navigate and not scene and settled and state and state.area == settled.area and state.x == settled.x and state.y == settled.y then
    local question = settled.flags .. settled.kind .. settled.objective .. "," .. settled.area .. "," .. px .. "," .. py
    if question ~= asked then
      asked = question
      settled.px, settled.py = px, py
      result = navigate(settled, GUIDE)
    end
  end
  if navigate and (emu.framecount() % 30 == 0 or not left) then left, top = bottomScreen() end
  if result and result.arrow and left and state then draw(result, left, top) end
  emu.frameadvance()
end
