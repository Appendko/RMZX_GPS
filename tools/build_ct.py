"""Builds GPS.CT (Cheat Engine table, Steam version) from tools/gps_ct.lua."""
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent


def build():
    lua = (ROOT / "tools" / "gps_ct.lua").read_text(encoding="utf-8")
    return f"""<?xml version="1.0" encoding="utf-8"?>
<CheatTable CheatEngineTableVersion="45">
  <CheatEntries>
    <CheatEntry>
      <ID>1</ID>
      <Description>"ZX GPS: tick the box to start"</Description>
      <VariableType>Auto Assembler Script</VariableType>
      <AssemblerScript>[ENABLE]
// Only an on/off box. The table's Lua script reads the game; nothing is changed in it.
[DISABLE]
</AssemblerScript>
    </CheatEntry>
  </CheatEntries>
  <LuaScript>{escape(lua)}</LuaScript>
</CheatTable>
"""


if __name__ == "__main__":
    (ROOT / "GPS.CT").write_text(build(), encoding="utf-8", newline="\r\n")
    print("wrote GPS.CT")
