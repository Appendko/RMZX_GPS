# ZX GPS

**English** | [日本語](README.ja.md) | [繁體中文](README.zh-TW.md)

A car-style GPS for **Rockman ZX / Mega Man ZX**. It reads where you are in the game, then shows and speaks the way to your mission's area.

Many players get lost between areas. ZX GPS tells you which door to take next, with an arrow that turns as you move.

**This is an alpha version.** Most of the routes have not been tested in a full playthrough yet. See [Known limits](#known-limits).

## You need

- Chrome or Edge on Windows
- Your own copy of the game (not included), in one of these:
  - **DS:** Rockman ZX (Japan) or Mega Man ZX (USA), in BizHawk **2.11**
  - **Steam, Japanese or English Edition:** Mega Man Zero/ZX Legacy Collection, with [Cheat Engine](https://www.cheatengine.org/) (tested with 7.7)

Download the zip from the Releases page and unpack it. Keep all the files in one folder.

## Start: BizHawk

1. Open the game in BizHawk.
2. In BizHawk, open **Tools > Lua Console** and load `gps.lua`.
3. Open `index.html` in Chrome or Edge and click **Click to start the voice**.
4. Accept a mission in the game. The GPS starts guiding you.

An arrow also appears in the bottom right corner of the DS bottom screen. A ring means you are at the door. There is no arrow when you should use a transerver, report, or are already in the mission's area. If that is all you want, you can skip step 3; the page adds the voice, the words and the languages.

To move, resize or turn off this arrow, or to make it guide you inside the area too, change the settings at the top of `gps.lua`. It is not drawn when the bottom screen is hidden or rotated.

## Start: Steam

1. Open `GPS.CT` in Cheat Engine. If it asks whether to run the Lua script, choose yes: the script is the GPS.
2. Tick the box next to **ZX GPS**. The text beside it says what it is waiting for, or that it is running.
3. Open `index.html` in Chrome or Edge and click **Click to start the voice**.
4. For an arrow on top of the game, click **Arrow window** and drag it where you like.
5. Start Rockman ZX or Mega Man ZX and accept a mission.

The table only reads the game's memory; it changes nothing in the game or your save. You can read its script in Cheat Engine with **Table > Show Cheat Table Lua Script**. Close Cheat Engine before you play online games, as some of them do not allow it.

## Choices on the page

These do not change the arrow on the DS screen.

- **Arrow window:** opens a small window with the arrow that stays on top of other windows. Drag it to any screen and resize it. Keep the main page open; closing it closes the arrow too.
- **Directions only:** leads you to the mission's area, then stays quiet until the mission's goal is done. Then it leads you back to report.
- **Full detail:** also leads you inside the area and says what to do there.
- **Language:** English, 日本語, 繁體中文. You can [add a language or your own voice](docs/add-a-language.md).

## Known limits

- The European DS version is not supported.
- **The English Edition on Steam is new and less tested.** Only the start of the first mission has been checked there.
- **The US DS version is new and less tested.** Only a few missions have been checked there.
- Use BizHawk 2.11. Other versions, 2.11.1 included, have not been tested with the GPS.
- **Steam is less tested than BizHawk.** Finishing a mission, most boss fights and the quests have not been tested there.
- Quests 2 to 6, 8 to 14, 18 and 20 have not been checked by completing them.
- For quests 1, 16 and 21 to 24, the GPS knows only the item's area, not its exact place.

If a direction is wrong, please open an issue and say which mission and area you were in.

## Thanks

**X GOD (艾克軋德) and [RMMH 洛克人回憶之館 / Rockman Memorial Hall](https://rmmh.blogspot.com/)**

The stage maps on RMMH helped us check the routes and directions in this project. Thank you for so many years of work for Rockman fans.

RMMH's maps are not included here. To see them, please visit [RMMH](https://rmmh.blogspot.com/).

**[MMHP / The Mega Man Home Page](https://www.mmhp.net/)**

Thank you for the detailed map of Rockman ZX. It shows how all the areas connect and which key card opens each door, and it helped us get the routes and key colours right. The map is not included here; please visit [MMHP](https://www.mmhp.net/) to see it.

## About

This is an unofficial fan project. It is not connected with Capcom, RMMH or MMHP. The code is under the [zlib License](LICENSE).

Notes on how the game stores its data are in [docs/ram-map.md](docs/ram-map.md), and for the Steam version in [docs/steam-collection.md](docs/steam-collection.md).
