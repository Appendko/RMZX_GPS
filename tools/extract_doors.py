"""Export the area and door tables from a BizHawk 2.11 Rockman ZX (JP) savestate."""
import json
import struct
import subprocess
import sys
import zipfile
from pathlib import Path

RAM_IN_CORE = 0x78C8BCC
AREAS, POINTS = 0xC66C4, 0xD87C8
SEATS, PAIRS = 13, 238  # points: 13 transerver seats, 238 doors, then their 238 partners
UNZSTD = ("const c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>"
          "process.stdout.write(require('zlib').zstdDecompressSync(Buffer.concat(c))))")


def read_ram(state):
    packed = zipfile.ZipFile(state).read("Core.bin.zst")
    core = subprocess.run(["node", "-e", UNZSTD], input=packed, capture_output=True, check=True).stdout
    ram = core[RAM_IN_CORE:RAM_IN_CORE + 0x400000]
    if ram[0x3FFE00:0x3FFE09] != b"ROCKMANZX":
        sys.exit("Main RAM not found: is this a JP state from BizHawk 2.11?")
    return ram


def read_areas(ram):
    areas = {}
    for i in range(71):
        raw = ram[AREAS + 4 * i:AREAS + 4 * i + 4]
        if raw[0] != i + 1:
            sys.exit(f"Unexpected area entry {i}: {raw.hex()}")
        areas[struct.unpack("<I", raw)[0]] = f"{chr(raw[3]).upper()}-{raw[1] >> 4}"
    return areas


def read_end(ram, areas, index):
    area, x, y = struct.unpack_from("<3I", ram, POINTS + 12 * index)
    short = lambda v: int(v / 4096) if v % 4096 == 0 else v / 4096
    return {"area": areas[area], "x": short(x), "y": short(y)}


if __name__ == "__main__":
    ram = read_ram(sys.argv[1])
    areas = read_areas(ram)
    doors = [{"id": i, "a": read_end(ram, areas, i), "b": read_end(ram, areas, i + PAIRS)} for i in range(SEATS, SEATS + PAIRS)]
    seats = [read_end(ram, areas, i) for i in range(SEATS)]
    out = Path(__file__).parent.parent / "data" / "doors.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"areas": {k & 0xFF: v for k, v in areas.items()}, "seats": seats, "doors": doors}, indent=1), encoding="utf-8")
    print(f"{len(areas)} areas, {len(doors)} doors -> {out}")
