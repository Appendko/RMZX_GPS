-- Runs tools/gps_ct.lua without Cheat Engine: a fake game in a table of bytes, and a clock moved by hand.
local folder = arg[1]
local clock, memory, pid, opened = 0, {}, 0, 0
local function put(address, value, size) for i = 0, size - 1 do memory[address + i] = value >> (8 * i) & 255 end end
local function get(address, size)
  if pid == 0 or opened ~= pid then return nil end
  local v = 0
  for i = 0, size - 1 do v = v | (memory[address + i] or 0) << (8 * i) end
  return v
end
function readQword(a) return get(a, 8) end
function readInteger(a) return get(a, 4) end
function readBytes(a, n) if pid == 0 then return nil end local t = {} for i = 1, n do t[i] = memory[a + i - 1] or 0 end return t end
function getTickCount() return clock end
function getProcessIDFromProcessName(name) assert(name == "MZZXLC.exe") return pid ~= 0 and pid or nil end
function getOpenedProcessID() return opened end
local record = { Active = false, Description = "" }
function openProcess(p) if opened ~= 0 then record.Active = false end opened = p end -- as Cheat Engine 7.7 does
function getAddressList() return { getMemoryRecordByID = function(id) assert(id == 1) return record end } end
local form = { OpenDialog1 = { FileName = "" }, SaveDialog1 = { FileName = "" } }
function getMainForm() return form end
function createTimer() return { destroy = function() end } end

dofile("tools/gps_ct.lua")
local function run(ms) for _ = 1, ms // 20 do clock = clock + 20 ZXGPS_TIMER.OnTimer() end end
local function state()
  local f = io.open(folder .. "state.js") if not f then return "no file" end
  local s = f:read("a") f:close() return (s:gsub("%s+$", ""))
end
local function expect(what, got, want) if got ~= want then error(what .. ": got " .. tostring(got) .. ", want " .. tostring(want), 0) end end
local function has(what, part) if not state():find(part, 1, true) then error(what .. ": " .. part .. " not in " .. state(), 0) end end

run(100) expect("off", state(), "no file")
record.Active = true run(100)
expect("wrong folder", record.Description, "ZX GPS: open GPS.CT from the ZX GPS folder, then tick the box again")
record.Active = false run(40)
form.OpenDialog1.FileName = folder .. "GPS.CT"
record.Active = true run(1200)
expect("no game", record.Description, "ZX GPS: waiting for the game")
expect("no game", state(), "window.GPS_STATE = null;")

pid = 7
put(0x14000003C, 0x100, 4) put(0x140000108, 1, 4) put(0x140000150, 0x3DFF000, 4)
run(1200) expect("other build", record.Description, "ZX GPS: this game version is not supported")
put(0x140000108, 0x650A33FF, 4)
run(1200) expect("title", record.Description, "ZX GPS: waiting for Rockman ZX (Japanese edition)")
expect("title", state(), "window.GPS_STATE = null;")

put(0x142A00C20, 0x1428CCDC0, 8) put(0x1428B0D60, 0x140F72D70, 8) put(0x1428B0DC9, 1, 1)
put(0x1428B5E58, 24 * 4096, 4) put(0x1428B5E5C, 93 * 4096, 4) put(0x1428B5E60, 0x64042010 + 0, 4) put(0x1428B5E60, 70, 1) put(0x1428B5E64, 16, 4)
put(0x1428B5D18, 86912, 4) put(0x1428B5D1C, 93 * 4096, 4)
put(0x1428B13A0 + (0xE1 >> 3), 1 << (0xE1 & 7), 1) put(0x1428B13FF, 2, 1) put(0x1428B1480, 0xE1, 4)
run(200) expect("playing", record.Description, "ZX GPS: running")
expect("playing", state(), 'window.GPS_STATE = {px:21.2, py:93.0, area:70, label:16, x:24, y:93, kind:"mission", objective:225, flags:"'
  .. ("00"):rep(0xE1 >> 3) .. "02" .. ("00"):rep(95 - (0xE1 >> 3) - 1) .. '02"};')
put(0x1428B5D18, 20 * 4096, 4) run(80) has("walking", "{px:20.0,")
put(0x1428B0DC9, 0, 1) put(0x1428B5E60, 16, 1) run(400) has("door change waits", "area:70,")
put(0x1428B0DC9, 1, 1) run(100) has("after the door", "area:16,")
put(0x1428B13FF, 4, 1) run(200) has("quest", 'kind:"quest"')
put(0x1428B0D60, 0x140F72BD0, 8) put(0x1428B0DC9, 3, 1) put(0x1428B5D18, 30 * 4096, 4) run(200) has("boss fight", "{px:30.0,")
put(0x1428B0D60, 0x140F70000, 8) put(0x1428B5D18, 31 * 4096, 4) run(200) has("unknown mode keeps the last", "{px:30.0,")
put(0x1428B0D60, 0x140F72EC0, 8) run(200) expect("title", state(), "window.GPS_STATE = null;")
put(0x1428B0D60, 0x140F72D70, 8) put(0x1428B0DC9, 1, 1) run(200) has("after the title", "{px:31.0,")
put(0x142A00C20, 0, 8) run(200) expect("left ZX", state(), "window.GPS_STATE = null;")
put(0x142A00C20, 0x1428CCDC0, 8) run(200) has("back in ZX", "area:16,")
pid = 0 run(40) expect("game closed", state(), "window.GPS_STATE = null;")
run(1200) expect("game closed", record.Description, "ZX GPS: waiting for the game")
pid = 9 run(1200) has("game restarted", "area:16,") expect("box stays on", record.Active, true)
run(1200)
record.Active = false run(40) expect("box off", state(), "window.GPS_STATE = null;")
expect("box off", record.Description, "ZX GPS: tick the box to start")
print("ok")
