"""What we publish must not show folders of someone's PC, and the zip must be complete."""
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from build_release import FILES

LOCAL = re.compile(r"\b[A-Za-z]:[\\/](?![\\/])|/[a-z]/Games|/(?:Users|home)/|AppData|[\w.+-]+@[\w-]+\.[\w.]+")


class Public(unittest.TestCase):
    def test_no_local_paths_or_addresses(self):
        names = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
        found = []
        for name in filter(None, names):
            if (ROOT / name).is_file() and name != "tests/test_public.py":
                text = (ROOT / name).read_text(encoding="utf-8")
                found += [(name, m.group()) for m in LOCAL.finditer(text)]
        self.assertEqual(found, [])

    def test_zip_has_every_file_the_programs_load(self):
        for name in FILES:
            self.assertTrue((ROOT / name).is_file(), name)
        page = (ROOT / "index.html").read_text(encoding="utf-8") + (ROOT / "voice.html").read_text(encoding="utf-8")
        for src in re.findall(r'<script src="([^"]+)"', page):
            self.assertIn(src, FILES)
        codes = re.search(r"\[(.*?)\]", (ROOT / "lang/languages.js").read_text(encoding="utf-8")).group(1)
        for code in re.findall(r'"([^"]+)"', codes):
            self.assertIn(f"lang/{code}.js", FILES)

    def test_links_in_the_zip_work(self):
        for name in FILES:
            if name.endswith(".md"):
                for link in re.findall(r"\]\(([^)#:]+)\)", (ROOT / name).read_text(encoding="utf-8")):
                    target = (ROOT / name).parent / link
                    self.assertIn(target.resolve().relative_to(ROOT).as_posix(), FILES, name)
