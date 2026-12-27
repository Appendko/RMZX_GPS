"""Build the zip for players: python tools/build_release.py v0.1.0-alpha"""
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["README.md", "README.ja.md", "README.zh-TW.md", "LICENSE", "GPS.CT", "gps.lua", "route.lua", "data.lua",
         "index.html", "voice.html", "voice.js", "route.js", "data.js",
         "docs/add-a-language.md", "docs/ram-map.md", "docs/steam-collection.md",
         "lang/languages.js", "lang/en.js", "lang/ja.js", "lang/zh-TW.js"]


def build(version):
    out = ROOT / "dist" / f"RMZX_GPS-{version}.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for name in FILES:
            z.write(ROOT / name, f"RMZX_GPS/{name}")
    return out


if __name__ == "__main__":
    print(build(sys.argv[1]))
