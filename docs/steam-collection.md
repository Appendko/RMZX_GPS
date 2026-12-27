# Rockman ZX in the Steam collection

How Rockman ZX is stored in memory in *Mega Man Zero/ZX Legacy Collection* (Steam app 999020), **Japanese edition**. The English edition uses the same addresses and mode values (checked at the start of the first mission: position, area, door, pause, objective and flags). What the values mean is explained in [ram-map.md](ram-map.md).

Everything here was found by reading only; the game's memory was never changed. Checked with `MZZXLC.exe` of 17,883,272 bytes, dated 2023-10-21. A game update can move every address, so `GPS.CT` checks the version first.

## The program

- One 64-bit program runs all six games. ZX is a native port, not an emulated cartridge: its tables and values are at new addresses, and pointers are 8 bytes instead of 4.
- The program file is packed, so searching the file finds nothing. Look in memory while the game runs.
- Random placement (ASLR) is switched off. The addresses below stayed the same after restarting the game.
- Meanings are the same as on the DS: mission numbers, flags, area codes, and positions in tiles × 4096.

## Addresses

| Value | Steam | DS | Evidence |
|---|---|---|---|
| Live x, y (i32, tiles × 4096) | `1428B5D18`, `1428B5D1C` | `0214F764`, `0214F768` | Followed walking and jumping in human form, ZX, HX, FX, LX and PX |
| Entry x, y | `1428B5E58`, `1428B5E5C` | `0214F85C`, `0214F860` | Changed at a door to the door's own position |
| Current area, label | `1428B5E60`, `1428B5E64` | `0214F864`, `0214F868` | Area changed at a door; labels matched two saves |
| Event flags (96 bytes) | `1428B13A0` | `021041CC` | Flag `E1` was set on accepting mission 16 |
| Mission and quest bits | `1428B13FF` | `0210422B` | Mission bit set on accepting. Quest bit not tested |
| Current mission flag (u32) | `1428B1480` | `021042AC` | Became `E1` on accepting |
| Mission script number | `1428B0E2C` | `0214F2C0` | Became 16 on accepting |
| Can move (u8) | `1428B0DC9` | `0214F269` | 1 when free or paused; 3 in a boss fight; 0 during a door change, a conversation, the transerver menu and the title story demo |
| Game mode (u64) | `1428B0D60` | `0214FCF4`, not the same variable | See below |
| Running game (u64) | `142A00C20` | none | `1428CCDC0` in ZX, `1427A2440` in ZX Advent, 0 in the collection menu. Zero games not checked |
| Play time (u32, frames) | `1428B5570` | `0215FEA8` | +60 per second |

Game mode values:

| Value | When |
|---|---|
| `140F72D70` | In play, including the pause and collection menus and the transerver |
| `140F72BD0` | In a fight behind a lotus, its talks included |
| `140F72EC0` | On the title, its menus and the story demo |
| `1404147D0` | For a moment after a defeat, and in part of the title demo |

Door table, with the same numbers as on the DS but in three pieces: seats `1422DE2F0`, first sides `1422DD7C0`, second sides `1422DCC90`. Area list: `1421F4644`. Each table appears twice in memory; why is not known.

## Easy mistakes

- **`1428B5F70` / `1428B5F74` are not the live position.** They follow walking but stay at the last ground position during a jump. Test a position address by jumping as well as walking.
- **The flags at `1428B557C` are a checkpoint copy.** They did not change when a mission was accepted. The DS has the same copy at `0215FEB4`.
- **ZX's values stay in memory after leaving ZX**, game mode included. Check the running game too.
- **An unknown game mode does not mean "not playing".** Only the title value does. Other boss fights may use values not listed here.
- **Save-Assist writes the save file at checkpoints**, even in a new game. Back up the save before experiments and restore it with the game closed.

## How to find addresses

What worked here, and may help with the other games in the collection:

1. **Read only.** Open the process for reading and list its memory areas. Back up the save first.
2. **Check whether the game is emulated.** Search for known pieces of the cartridge's program and tables. If a full copy of the DS or GBA memory exists, every known address works after adding one offset. ZX has no such copy.
3. **For a port, search for a known table**, not a single value. A long table gives one certain match. For ZX these were the area and door tables (DS `020C66C4` and `020D87C8`).
4. **Find live values by comparing.** Read, move or change one thing in the game, then read again. Known units help: ZX positions are tiles × 4096.
5. **Expect wider structures.** Values may keep their order, but pointers take 8 bytes instead of 4, so offsets grow.
6. **Check again** after restarting the game and in another stage.
7. **Record the program's size and date** with every address.

## Compared with the Japanese cartridge

ZX's files are in `nativePCx64\RZZC\ZX\DATA`. `ds_jp` holds all 1,640 files of the Japanese cartridge, unchanged. In `DATA` itself, 1,578 are identical and 62 differ. **No walls, floors or room layouts differ**, so the DS routes also fit here:

| Files | What differs |
|---|---|
| 55 of the 58 text files (`talk_*`, `m_*`) | Only leftover bytes after the end of the text were cut off |
| `talk_tw2_jp1`, `talk_tw2_jp2`, `m_sub_jp` | Text. The wording was not decoded |
| `a01` (A-1) | Only the characters' pictures |
| `h01` (H-1) | The same file as on the US cartridge. Collision data and all 60 old map screens are identical; five extra copies of the last screen and other sprite data were added |
| `sub`, `title` | Pictures of the menu and title screens |

Not covered: objects such as items, enemies and characters. Their positions are in the program, not in these files. Which folder the game reads for each language is not known.

An area file starts with a count and offsets; the top bit marks a section packed with LZ10. Section 0 is the map: blocks of 8 bytes, 2 bytes of collision per block, then screens of 16 × 12 blocks. Section 1 is sprite pictures.

## Cheat Engine and the page

- Cheat Engine 7.7 runs the table's Lua. Read pointers with `readQword`.
- When the game restarts, Cheat Engine unticks the table's box as the script opens the new process. `GPS.CT` ticks it again within one second.
- With a 20 ms timer, `state.js` was 0.06 tiles behind the player (median) and 1.15 at most.
- The arrow window is Chrome's Document Picture-in-Picture, which works from a local `file://` page. It needs one click to open, and the main page must stay open. Keep the timer in the main page: a timer made in the small window slowed to once per second.

## Not tested

- Casual Scenario Mode, and the English edition after the first door of the first mission
- Finishing and reporting a mission
- Boss fights other than one behind a lotus
- Quests
