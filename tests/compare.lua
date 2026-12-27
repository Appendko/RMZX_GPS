-- Used by lua.test.js: reads states (tab separated) from stdin and prints route.lua's answers.
local router = dofile("route.lua")(dofile("data.lua"))
for line in io.lines() do
  local f = {}
  for v in (line .. "\t"):gmatch("(.-)\t") do f[#f + 1] = v end
  local n = tonumber
  local r = router.navigate({ area = n(f[1]), x = n(f[2]), y = n(f[3]), px = n(f[4]), py = n(f[5]), kind = f[6], objective = n(f[7]), flags = f[8] }, f[9])
  print(table.concat({ r.status, tostring(r.arrow), r.goal or "", r.via or "", tostring(r.quiet or false) }, "\t"))
end
