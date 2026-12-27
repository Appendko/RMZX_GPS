import json
import os
import sys
import unittest
from pathlib import Path

DATA = Path(__file__).parent.parent / "data"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


class Doors(unittest.TestCase):
    def test_areas(self):
        areas = load("doors.json")["areas"]
        self.assertEqual(len(areas), 71)
        self.assertEqual((areas["1"], areas["10"], areas["66"]), ("A-1", "C-2", "O-2"))

    def test_doors_match_real_walks(self):
        doors = {d["id"]: d for d in load("doors.json")["doors"]}
        self.assertEqual(sorted(doors), list(range(13, 251)))
        self.assertEqual(doors[59]["b"], {"area": "C-2", "x": 251, "y": 58})
        self.assertEqual(doors[64]["b"], {"area": "D-1", "x": 22, "y": 37})

    def test_seats_are_in_hidden_rooms(self):
        self.assertEqual({s["area"] for s in load("doors.json")["seats"]}, {"Z-1"})


ROM = Path(os.environ.get("ZX_ROM", ""))  # your own Japanese ROM file


@unittest.skipUnless(ROM.is_file(), "set ZX_ROM to your own Japanese ROM file")
class Objects(unittest.TestCase):
    """The object types must line up with the places; checked against what the running game puts there."""

    def setUp(self):
        sys.path.insert(0, str(DATA.parent / "tools"))
        from extract_objects import area_code, objects
        rom = ROM.read_bytes()
        self.areas = {name: int(n) for n, name in load("doors.json")["areas"].items()}
        self.at = lambda area: {(x, y): kind for x, y, kind in objects(area_code(rom, self.areas[area]))}
        self.objects = lambda area: objects(area_code(rom, self.areas[area]))

    def test_seen_in_the_game(self):
        self.assertEqual(self.at("K-1")[470.5, 45.5], "01 02 02 00 00 00")  # an ordinary enemy
        self.assertEqual(self.at("K-4")[169.5, 25.5], "02 06 00 13 02 00")  # quest 35's part
        self.assertEqual(self.at("X-1")[50.5, 69.5], "41 05 48 00 00 00")  # quest 33's client
        self.assertEqual(self.at("X-1")[34.5, 69.5], "41 05 48 00 01 00")  # quest 35's client

    def test_every_place_has_a_type(self):
        unknown = [(a, x, y) for a in self.areas if a[0] != "Z" for x, y, kind in self.objects(a) if kind == "unknown"]
        self.assertEqual(unknown, [])


class Missions(unittest.TestCase):
    def setUp(self):
        self.missions = load("missions.json")

    def test_all_forty(self):
        self.assertEqual([m["number"] for m in self.missions.values()], list(range(1, 41)))

    def test_targets_are_real_areas(self):
        areas = set(load("doors.json")["areas"].values())
        for mission in self.missions.values():
            self.assertTrue(mission["targets"])
            self.assertLessEqual(set(mission["targets"]), areas)

    def test_known_missions(self):
        for flag, target in {"193": "H-4", "201": "J-5", "204": "K-4"}.items():
            self.assertEqual(self.missions[flag]["targets"], [target])


class Segments(unittest.TestCase):
    def setUp(self):
        self.doors = load("doors.json")["doors"]
        data = load("segments.json")
        self.segments, self.extra, self.reports = data["segments"], data["extra_links"], data["report_points"]
        self.owner = {end: name for name, ends in self.segments.items() for end in ends}

    def links(self):
        return [(self.owner[f"{d['id']}a"], self.owner[f"{d['id']}b"]) for d in self.doors] + [tuple(x) for x in self.extra]

    def reach(self, start, links):
        seen, queue = set(), [start]
        while queue:
            here = queue.pop()
            if here not in seen:
                seen.add(here)
                queue += [b for a, b in links if a == here] + [a for a, b in links if b == here]
        return seen

    def test_every_end_in_exactly_one_segment(self):
        listed = [end for ends in self.segments.values() for end in ends]
        wanted = [f"{d['id']}{side}" for d in self.doors for side in "ab"]
        self.assertEqual(sorted(listed), sorted(wanted))

    def test_segment_name_matches_area(self):
        for door in self.doors:
            for side in "ab":
                self.assertEqual(self.owner[f"{door['id']}{side}"].split("#")[0], door[side]["area"])

    def test_no_door_leads_back_into_its_own_room(self):
        self.assertEqual([link for link in self.links() if link[0] == link[1]], [])

    def test_all_connected_when_warping(self):
        stations = [name for name, r in self.reports.items() if r["kind"] == "transerver"]
        self.assertEqual(len(stations), 13)
        self.assertEqual([self.reports[name]["unlock_flag"] for name in stations], list(range(0x2DC, 0x2E9)))
        warps = [(stations[0], other) for other in stations[1:]]
        self.assertEqual(set(self.segments) - self.reach("A-1#1", self.links() + warps), set())

    def test_only_the_base_needs_a_warp(self):
        missing = set(self.segments) - self.reach("A-1#1", self.links())
        self.assertEqual({name.split("#")[0][0] for name in missing}, {"X", "Z"})
        self.assertEqual([self.reports[n]["label"] for n in missing if n[0] == "Z"], ["X-1"])

    def test_every_mission_target_has_a_room(self):
        areas = {name.split("#")[0] for name in self.segments}
        for mission in load("missions.json").values():
            self.assertLessEqual(set(mission["targets"]), areas)


if __name__ == "__main__":
    unittest.main()
