"""List the objects placed in one area, read from the ROM: python tools/extract_objects.py "your ROM.nds" B-2

Positions are in tiles (16 pixels), the same unit as doors.json. The six bytes are the object's class, type and settings.
"""
import json, struct, sys
from pathlib import Path


def unpack(data):
    """Undo the Nintendo DS code compression (read from the end backwards)."""
    extra = struct.unpack_from("<I", data, len(data) - 4)[0]
    if extra == 0:
        return bytes(data)
    head = struct.unpack_from("<I", data, len(data) - 8)[0]
    out = bytearray(data) + bytearray(extra)
    src, dst, stop = len(data) - (head >> 24), len(out), len(data) - (head & 0xFFFFFF)
    while src > stop:
        src -= 1
        flags = out[src]
        for bit in range(8):
            if src <= stop:
                break
            if flags & 0x80 >> bit:
                src -= 2
                pair = out[src] | out[src + 1] << 8
                for _ in range((pair >> 12) + 3):
                    dst -= 1
                    out[dst] = out[dst + (pair & 0xFFF) + 3]
            else:
                src -= 1
                dst -= 1
                out[dst] = out[src]
    return bytes(out)


def area_code(rom, area_id):
    number = area_id + (43 if area_id <= 64 else 45)
    word = lambda at: struct.unpack_from("<I", rom, at)[0]
    entry = struct.unpack_from("<8I", rom, word(0x50) + number * 32)
    start = word(word(0x48) + entry[6] * 8)
    return unpack(rom[start:start + (entry[7] & 0xFFFFFF)])


def is_type(r):
    """A type record: class, type and settings (6 bytes), a flag it waits for or FFFF (2), a mark (2) and two zeros."""
    return (len(r) == 12 and r[0] and 0 < r[1] < 16 and (r[6:8] == b"\xff\xff" or r[7] < 3)
            and r[8:10] in (b"\xff\0", b"\0\0", b"\1\0") and r[10:] == b"\0\0")


def objects(code):
    end = code.find(b"\xff\xff\xff\x7f\xff\x7f\0\0")  # closes the position list
    places, at = [], end
    while at >= 8:
        x, zero, y, kind = struct.unpack_from("<4H", code, at - 8)
        if zero or kind > 200 or y > 0x2000 or (places and x > places[0][0]):
            break
        places.insert(0, (x, y, kind))
        at -= 8
    types, at = [], 0
    while at < len(code) - 12:  # the type list is the longest run of type records
        run = []
        while is_type(code[at + 12 * len(run):at + 12 * len(run) + 12]):
            run.append(code[at + 12 * len(run):at + 12 * len(run) + 6])
        if len(run) > len(types):
            types = run
        at += max(12 * len(run), 2)
    return [(x / 16, y / 16, types[k].hex(" ") if k < len(types) else "unknown") for x, y, k in places]


if __name__ == "__main__":
    areas = json.loads((Path(__file__).parent.parent / "data" / "doors.json").read_text(encoding="utf-8"))["areas"]
    area_id = next(int(k) for k, v in areas.items() if v == sys.argv[2])
    for x, y, kind in objects(area_code(Path(sys.argv[1]).read_bytes(), area_id)):
        print(f"{x:7.1f} {y:6.1f}  {kind}")
