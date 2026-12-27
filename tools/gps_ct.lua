-- ZX GPS for Mega Man Zero/ZX Legacy Collection (Steam), Rockman ZX, Japanese edition.
-- Only reads the game. It writes one file, state.js, next to this table; index.html shows and speaks the way.
-- Addresses are explained in docs/steam-collection.md. GPS.CT is built from tools/gps_ct.lua by tools/build_ct.py.

local PROCESS = "MZZXLC.exe"
local BASE, BUILD_TIME, IMAGE_SIZE = 0x140000000, 0x650A33FF, 0x3DFF000 -- the only game version checked
local GAME, ZX = 0x142A00C20, 0x1428CCDC0 -- the running game; ZX's other values stay in memory after leaving it
local MODE, TITLE = 0x1428B0D60, 0x140F72EC0 -- also the title's menus and story demo
local PLAYING = { [0x140F72D70] = true, [0x140F72BD0] = true } -- the second one: fight in a room behind a lotus
local CAN_MOVE = 0x1428B0DC9 -- 0 in door changes and menus: keep the last instruction
local FLAGS, OBJECTIVE = 0x1428B13A0, 0x1428B1480 -- the copy at 1428B557C is a checkpoint: do not use it
local ENTRY = 0x1428B5E58 -- entry x, entry y, area, label
local LIVE = 0x1428B5D18 -- x, y
local TICK, SETTLE_TICKS, WRITE_MS = 20, 4, 45

local record = getAddressList().getMemoryRecordByID(1)
local out, active, attached, looked
local keepUntil = 0
local written, previous, stable, writtenAt, wx, wy

local function show(message)
  message = "ZX GPS: " .. message
  if record.Description ~= message then record.Description = message end
end

local function u32(bytes, at) return bytes[at] | bytes[at + 1] << 8 | bytes[at + 2] << 16 | bytes[at + 3] << 24 end

-- Same format as gps.lua. nil when the game cannot be read, "null" when ZX is not being played.
local function read()
  local game, mode = readQword(GAME), readQword(MODE)
  if not game or not mode then return nil end
  if game ~= ZX or mode == TITLE then return "null", false, 0, 0 end
  if not PLAYING[mode] then return written, true, 0, 0 end -- a mode not seen before: keep the last instruction
  local move, flags, objective = readBytes(CAN_MOVE, 1, true), readBytes(FLAGS, 96, true), readBytes(OBJECTIVE, 4, true)
  local entry, live = readBytes(ENTRY, 16, true), readBytes(LIVE, 8, true)
  if not (move and flags and objective and entry and live and #flags == 96 and #entry == 16 and #live == 8) then return nil end
  local hex = {}
  for i, b in ipairs(flags) do hex[i] = string.format("%02x", b) end
  local quest = flags[96] -- bit 1: story mission, bit 2: quest
  local kind = quest & 2 ~= 0 and "mission" or quest & 4 ~= 0 and "quest" or ""
  local text = string.format('area:%d, label:%d, x:%.15g, y:%.15g, kind:"%s", objective:%d, flags:"%s"}',
    entry[9], entry[13], u32(entry, 1) / 4096, u32(entry, 5) / 4096, kind, u32(objective, 1), table.concat(hex))
  return text, move[1] == 0, u32(live, 1) / 4096, u32(live, 5) / 4096
end

local function write(text, px, py)
  local file = io.open(out, "w")
  if not file then return show("cannot write state.js in this folder") end
  file:write("window.GPS_STATE = ", text ~= "null" and string.format("{px:%.1f, py:%.1f, ", px, py) or "", text, ";\n")
  file:close()
  written, wx, wy, writtenAt = text, px, py, getTickCount()
end

local function exists(path)
  local file = io.open(path, "r")
  if file then file:close() end
  return file ~= nil
end

local function start()
  written, previous, stable, writtenAt, wx, wy, attached, looked = nil, nil, 0, 0, 0, 0, false, 0
  out = nil
  for _, dialog in ipairs({ getMainForm().OpenDialog1, getMainForm().SaveDialog1 }) do
    local folder = (dialog.FileName or ""):match("^(.*[\\/])")
    if folder and exists(folder .. "index.html") and exists(folder .. "route.js") then out = folder .. "state.js" break end
  end
  if not out then return show("open GPS.CT from the ZX GPS folder, then tick the box again") end
  write("null", 0, 0)
end

local function attach()
  if getTickCount() - looked < 1000 then return end
  looked = getTickCount()
  local pid = getProcessIDFromProcessName(PROCESS)
  if not pid or pid == 0 then return show("waiting for the game") end
  if getOpenedProcessID() ~= pid then
    keepUntil = getTickCount() + 1000
    openProcess(pid)
  end
  local header = readInteger(BASE + 0x3C)
  if not header then return show("waiting for the game") end
  if readInteger(BASE + header + 8) ~= BUILD_TIME or readInteger(BASE + header + 0x50) ~= IMAGE_SIZE then
    return show("this game version is not supported")
  end
  attached = true
end

local function tick()
  -- Cheat Engine unticks the box when another process is opened, for example after the game restarts.
  if active and not record.Active and getTickCount() < keepUntil then record.Active = true end
  if record.Active ~= active then
    active = record.Active
    if active then start() else
      if out then write("null", 0, 0) end
      show("tick the box to start")
    end
  end
  if not active or not out then return end
  if not attached then return attach() end
  local text, scene, px, py = read()
  if not text then
    attached = false
    return write("null", 0, 0)
  end
  show(text == "null" and "waiting for Rockman ZX (Japanese edition)" or "running")
  stable = text == previous and stable + 1 or 0
  previous = text
  if stable < SETTLE_TICKS or scene then return end
  local moved = text ~= "null" and math.abs(px - wx) + math.abs(py - wy) >= 0.25
  if text ~= written or (moved and getTickCount() - writtenAt >= WRITE_MS) then write(text, px, py) end
end

if ZXGPS_TIMER then ZXGPS_TIMER.destroy() end -- the table was opened again
ZXGPS_TIMER = createTimer(nil, false)
ZXGPS_TIMER.Interval = TICK
ZXGPS_TIMER.OnTimer = tick
ZXGPS_TIMER.Enabled = true
