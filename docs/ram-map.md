# Rockman ZX (Japan) RAM map

How the game stores rooms, doors and missions. Found and tested in BizHawk 2.11 (MelonDS core), game code ARZJ.

- Addresses are as the game sees them. In BizHawk's "Main RAM" domain, subtract `0x02000000`.
- Values are little-endian.
- **US version (Mega Man ZX, ARZE):** the values under "Where the player is", "Is the game being played", "Missions" and "Event flags" are `0x400` further on, for example flags at `0x021045CC`. The game mode is `0x0204BD65` in play and `0x0204CFB1` on the title screen. Flag numbers, areas, doors and object places are the same. The tables and code are also elsewhere, but not by the same distance. Checked 2026-12-27 by comparing both ROMs and by playing mission 1. In missions 2, 4 and 10 and quests 31 and 32, placed near the goal, the same flags were set as in the Japanese version.
- The game code is at `0x023FFE0C` while the game runs.
- The European version was not checked.

**Evidence:** *Confirmed* = changed or walked in the running game and seen on screen. *Code* = read or run from the game's own code. *Observed* = consistent in RAM samples only.

## Where the player is

| Address | Size | Meaning | Evidence |
|---|---|---|---|
| `0x0214F85C` | 4 | X where the player entered the current room, × 4096 | Confirmed |
| `0x0214F860` | 4 | Y where the player entered, × 4096 | Confirmed |
| `0x0214F864` | 4 | Actual current area (area code, below). Z-1 in transerver and data rooms | Confirmed |
| `0x0214F868` | 4 | Last area with a visible label. Changes about 11 frames after the room does; not changed by Z rooms | Confirmed |

The entry point does not move with the player. It changes on going through a door, so it identifies which door was used. Using a transerver or data panel sets it to the panel's own position, in the middle of the room.

The live position is at `0x0214F764` (x) and `0x0214F768` (y, at the feet), also × 4096. It belongs to the player record at `0x0214F708`; the pointer to it is at `0x0214EFD8`. Confirmed by walking in Model X and in human form, and after changing back.

Do not use `0x02152224` / `0x02152228`. They usually hold the same x and a y 1.13 tiles higher, but belong to a helper object. After changing form they can stop moving, even back in Model X.

| Address | Size | Meaning | Evidence |
|---|---|---|---|
| `0x0214F7B2`, `0x0214F7B4` | 2 | Player's health and its maximum | Confirmed (hits, refilled by hand) |
| `0x0214FDE4` | 2 | Boss health as shown by the gauge: 64, or 96 for the bosses in O-2 and D-5; 0 without a gauge | Confirmed |
| `0x02150CAA` | 2 | Health of the boss itself (record `0x02150C00` + `0xAA`). Writing 1 makes the next hit the last | Confirmed in every boss fight below |

Player and enemy records share a layout: x at +`5C`, y at +`60`, health at +`AA`.

To change to human form: X, then Right, then A.

## Is the game being played

| Address | Size | Meaning | Evidence |
|---|---|---|---|
| `0x0214FCF4` | 4 | Game mode, a code pointer: `0x0204B4AD` in play, `0x0204C6ED` on the title screen, its menus and its demos, 0 at power-on | Same in every sample: title, story demo, action demo, new game, loaded save, pause menu |
| `0x0214F269` | 1 | 1 while the player can move (also while paused), 2 or 3 in boss fights; 0 in story scenes, conversations, fades and on the title | Same in every sample: opening scenes, conversations in A-1 and C-2, free play, demos |
| `0x0215FEA8` | 4 | Play time in frames (60 per second). It also counts in the demos | Confirmed |

The title demos run real scenes: area, mission and position all hold believable values, so check the game mode first. Story scenes and dialogue during play also use `0x0204B4AD`; `0x0214F269` tells those apart.

## Area codes

An area code is 4 bytes. C-2 is `0A 20 03 63`:

| Byte | Example | Meaning |
|---|---|---|
| 0 | `0A` | Area ID, 1 to 71 |
| 1 | `20` | High 4 bits: the number in the label (2) |
| 2 | `03` | Letter as a number, A = 1 |
| 3 | `63` | Letter in lowercase ASCII (`c`) |

| IDs | Areas | IDs | Areas |
|---|---|---|---|
| 1–4 | A-1 to A-4 | 42–46 | I-1 to I-5 |
| 5–8 | B-1 to B-4 | 47–51 | J-1 to J-5 |
| 9–14 | C-1 to C-6 | 52–56 | K-1 to K-5 |
| 15–19 | D-1 to D-5 | 57–60 | L-1 to L-4 |
| 20–27 | E-1 to E-8 | 61–63 | M-1 to M-3 |
| 28–32 | F-1 to F-5 | 64 | N-1 |
| 33–37 | G-1 to G-5 | 65–66 | O-1, O-2 |
| 38–41 | H-1 to H-4 | 67–69 | X-1 to X-3 (Guardian Base) |
| | | 70–71 | Z-1, Z-2 |

Players never see "Z". Z-1 holds every transerver and data room; Z-2 holds side rooms off D-4. C-4 to C-6 have codes but do not appear on the reference maps.

## Tables

These are in RAM once the game is running. They were not found as plain data in the ROM file.

| Address | Contents | Evidence |
|---|---|---|
| `0x020C66C4` | 71 area codes, in ID order | Observed |
| `0x020D87C8` | 489 points of 12 bytes: area code, x × 4096, y × 4096. Points 0–12 are the 13 transerver seats | Confirmed |
| `0x020D8864` | Points 13–250: one side of 238 doors | Confirmed for 16 exits |
| `0x020D938C` | Points 251–488: the other sides. Door *i* pairs with point *i* + 238 | Confirmed for 16 exits |
| `0x020D8794` | 13 areas that have a transerver | Observed |
| `0x020DA274` | Areas with a data room: C-2, C-3, H-4, J-1 | Observed |
| `0x020DA298` | Eight boss areas: E-7, G-5, F-5, H-4, I-3, K-4, J-5, L-4 | Observed |
| `0x020DB9CC` | Area pairs joined through a transerver or data room, such as B-2/C-1 | Observed |
| `0x020DB9FC` | Area pairs in 12-byte records (two areas and a number); probably lines on the pause menu map | Observed |
| `0x020D6A24` | 40 mission flag numbers; order is rotated, so not indexed by mission | Observed |

Walk-through doors at screen edges have two entries, one per direction. Doors in the background have one entry, with the background door on the second side.

Rooms are laid out on a grid of 16 × 12 units per screen, so a left-edge exit has x = 16n + 2 and a right-edge exit x = 16n − 2. One area can hold several separate rooms; `data/segments.json` lists them.

Example door: point 59 is Z-1 at (18, 70), leading to C-2 at (251, 58). `data/doors.json` has all of them.

Two links on the reference maps have no door record: K-1/K-2 and K-2/K-3.

## Missions

| Address | Size | Meaning | Evidence |
|---|---|---|---|
| `0x0210422B` | 1 | Bit 1 (`& 2`): story mission active. Bit 2 (`& 4`): quest active | Confirmed |
| `0x021042AC` | 4 | Flag number of the current mission. The pause menu uses this | Confirmed |
| `0x0214F2C0` | 1 | Mission number, 1 to 40. Changes on quitting, so check `0x0210422B` too | Confirmed |
| `0x021042A8`, `0x0215FF90`, `0x02160074` | 1 | Copies of the mission number. Not updated by quitting | Observed |
| `0x0214F2CF` | 1 | Progress within a scene. From an older note; not studied | – |
| `0x0214FD24` | 4 | Pointer that also follows mission state: `0x020F3F38` active, `0x0214FD38` not. Prefer `0x0210422B` | Observed |

`0x0214FCE6` looks like a mission flag at the base but flickers between 2 and 3 in the field. Do not use it.

## Event flags

Story and mission progress is an array of single bits starting at `0x021041CC`:

    set = byte[0x021041CC + (n >> 3)] & (1 << (n & 7))

Starting a mission stores its flag number in `0x021042AC` and sets that flag. For example, mission 8 is flag `0xC1`.

A mission's goal is reached when all its "done" flags are set. The pause menu then changes from the destination to しゅうりょうをほうこくしてください (report completion). Letter quests (24 to 30) work the other way: flags `0x2A0` to `0x2A6` are set while the letter is still undelivered. Mission 16 never reports as done.

### Unlocked transervers

Flags `0x2DC` to `0x2E8` are set when a transerver can be used as a transfer destination. In RAM they are bits 4–7 of `0x02104227`, all of `0x02104228`, and bit 0 of `0x02104229`.

| Flag | Transerver | Flag | Transerver | Flag | Transerver |
|---|---|---|---|---|---|
| `2DC` | A-2 | `2E1` | F-5 | `2E6` | M-3 |
| `2DD` | B-2 | `2E2` | G-5 | `2E7` | O-2 |
| `2DE` | C-2 | `2E3` | I-3 | `2E8` | X-1 (base) |
| `2DF` | D-2 | `2E4` | K-4 | | |
| `2E0` | E-7 | `2E5` | L-4 | | |

The transfer menu leaves out the station the player is standing in. Data rooms have no unlock flag; the reference map lists them as save and missions only.

| No. | Flag | Title | Destination shown | Done when set |
|---|---|---|---|---|
| 1 | `92` | イレギュラーのついせき | A-2 | `1AC` |
| 2 | `95` | ジルウェのそうさく | B-1・B-2 | `1B0` |
| 3 | `99` | ガーディアンのテスト | C-1・C-2 | `29B` |
| 4 | `A2` | 地上部隊のえんじょ | D-2 | `1B1` |
| 5 | `AB` | 発電所の調査 | E-7 | `194` |
| 6 | `AE` | ソウナンシャのたんさく | F | `195` |
| 7 | `B1` | イレギュラーのげきたい | G | `196` |
| 8 | `C1` | ライブメタルのついせき | H-4 | `197` |
| 9 | `C5` | みんかんじんのキュウシュツ | I-3 | `C6` |
| 10 | `C9` | データディスクのだっかん | J-5 | `2B6` |
| 11 | `CC` | ハックツ部隊のしゅうげき | K-4 | `19A` |
| 12 | `D0` | けんきゅうじょのボウエイ | L-4 | `19B` |
| 13 | `D3` | ベースのボウエイ | X（ベース） | `1AD` |
| 14 | `DA` | モデルV本体のハックツそし | M | `1AE` |
| 15 | `DD` | イレギュラーぐんのゲキタイ | O | `1AF` |
| 16 | `E1` | モデルVのハカイ | D-4・D-5 | – |
| 17 | `E4` | はなのそうさく | A-1 | `E5` |
| 18 | `EA` | ざっそうのじょきょ | C-2 | `EB`–`F4` |
| 19 | `F8` | こどものそうさく | G-1・G-2 | `F9`–`FD` |
| 20 | `102` | クイズのあいて | C-1・C-3 | `103` |
| 21 | `108` | もういちど クイズのあいて | C-1・C-3 | `10A` |
| 22 | `10F` | いけのジョウカ | B-4 | `175`–`179` |
| 23 | `113` | シメジのそうさく | A-2 | `115` |
| 24 | `119` | てがみのそうふ | C-2 | `2A0` clear |
| 25 | `11D` | もういちど てがみのそうふ | C-2 | `2A1` clear |
| 26 | `121` | またまた てがみのそうふ | C-2 | `2A2` clear |
| 27 | `125` | これまた てがみのそうふ | C-2 | `2A3` clear |
| 28 | `129` | やっぱり てがみのそうふ | C-2 | `2A4` clear |
| 29 | `12D` | さいごの てがみのそうふ | C-2 | `2A5` clear |
| 30 | `131` | へんじのそうふ | X-1（ベース） | `2A6` clear |
| 31 | `136` | ポシェットのそうさく | B-2 | `137` |
| 32 | `13C` | しんじゅのたんさく | F-2 | `13D` |
| 33 | `142` | がんせきのたんさく | K-1 | `143` |
| 34 | `148` | がんせきのハカイ | E-4 | `149` |
| 35 | `14F` | ネジのしゅうしゅう | K-3～K-5 | `150` |
| 36 | `155` | へやのかたづけ | C-1 | `156`–`159` |
| 37 | `15D` | ちりょうぶっしのチョウタツ | L-1～L-3 | `15E` |
| 38 | `161` | エナジーパックのチョウタツ | L-1～L-3 | `162` |
| 39 | `166` | ちりょうぶっしのチョウタツ | L-1～L-3 | `167` |
| 40 | `16A` | エナジーパックのチョウタツ | L-1～L-3 | `16B` |

**Quests, checked 2026-12-24:** all 24 were accepted through the operator's menu at the Guardian Base in a scratch emulator (not played). Each set its own flag, `0x021042AC`, the script number and the quest bit, which is flag `2FA` (a story mission sets `2F9`). Letter quests also set their `2A0` to `2A6` flag at that moment. The captured states are in `tests/quests.json`.

The flag just before a quest's own flag means "offered": with `E3` set, the operator lists quest 17 (`E4`). Mission 16 works the same way with `E0`. Normally a character sets it; the test set it by hand.

Numbers 1 to 16 are story missions; 17 to 40 are quests. Flag numbers are hexadecimal. Titles and destinations were read from the pause menu by setting each mission in a copy of the game.

## Mission steps

Flags between two mission numbers are that mission's inner steps. `data/missions.json` holds the places used by the GPS.

Checked on 2026-12-23 by placing the player beside each spot in a scratch emulator, with the earlier flags set by hand:

| Mission | What starts where |
|---|---|
| 1 | Boss A-2, x 146 |
| 2 | Any one item: `297` B-1 (98.6, 56.5), `298` B-1 (231.6, 52.4), `299` B-2 (70.2, 44.6), `29A` B-2 (137.3, 41.6). Then boss B-2, x 239. Without an item the boss does not appear |
| 3 | Guardians: `9A` C-1 (34.5, 56.5), `9B` C-1 (300.5, 80.5), `9C` C-1 (493.5, 19.5), `9D` C-1 (493.5, 46.5), `9F` C-2 (203.5, 55.5), `29B` C-2 (248.5, 57.5). See below for `9D` |
| 4 | Boss D-2, x 481. Needs `0D` and `0E` (two things in D-2, near x 208 and 248; both are cleared on entering the area) and `A8` (first talk) |
| 5, 6, 7 | Boss E-7 x 49, F-5 x 34, G-5 x 178 |
| 8, 10, 11, 12 | Boss H-4 x 34, J-5 x 34, K-4 x 242, L-4 x 173 |
| 9 | Talk at I-1 x 16-24, then at I-3 x 127 ("people are captured in that room"). The machine is at I-3 (120, 56.5). One hit with the Z-Saber from either side breaks it: `17C` is set, the last talk starts, then `C6`. Model X shots did nothing. Checked 2026-12-25. The scene that creates the machine runs before script step 7 |
| 13 | `D4` first talk, `D5` on entering X-2, fight on the deck of X-1 (x < 48, y < 48) sets `D6`, then the boss in X-3 on entering. Without `D6` nothing starts in X-3. One elevator at X-1 x 57 joins all floors, y 43 to 93 (ridden up from y 69 in a test) |
| 14 | Boss M-3, x 82 |
| 15 | Boss O-2, x 371 |
| 16 | Eight bosses in Z-2 from the D-4 lotus rooms, then talk at D-5 x 171, last boss at D-5 x 264. Stand on the middle of a lotus and press Up (tested on four). In the boss room the area ID still says D-4 and the arrival point is the middle of the lotus room, (24 or 56, 22 or 46); only the live position shows the boss room |

**Boss defeats, checked 2026-12-24:** every boss was really beaten in a scratch emulator, with its health lowered to 1 and the player kept alive. The player was placed near the boss with the earlier flags set by hand, so the way there was not played.

- Missions 1, 2, 4 to 8, 11 and 14: the "done" flag is set as the boss dies. Mission 12: after the talk that follows.
- Mission 10: the boss sets `191` and then `199`. `2B6` is set by picking up the box on the floor of the same room, at J-5 x 45.
- Mission 13: destroying the containers and enemies on the deck of X-1 sets `D6`; the boss in X-3 sets `1AD`.
- Missions 13 and 15: after the talk the game goes to X-2 and closes the mission by itself. There is nothing to report.
- Mission 16: all eight bosses in Z-2 set their flags `19C` to `1A3`. The first fight in D-5 sets `1B2`; the rest of that fight and the ending were not played.
- Mission 3: `9D` is set by talking to him in human form. He does not run away then.

The states before and after are in `tests/bosses.json`.

### Between missions

Sometimes the story sends the player somewhere while no mission is active. `data/story.json` lists these moments. A mission's "closed" flag is set when it is reported: `97` (2), `A0` (3), `A9` (4), `C2` (8), `C7` (9), `CA` (10), `CD` (11), `D1` (12), `DB` (14), `DE` (15).

| When | What happens | Evidence |
|---|---|---|
| `97` and `A0` set | A call: come to the Guardian Base by transerver. Sets `A3` and `2E8` (transfer to the base). The data room between C-2 and D-1 cannot transfer, so the way leads on to D-2 | Call and flags seen in a scratch emulator |
| `C2`, `C7`, `CA`, `CD` and `D1` set | A call: six Live Metals, come back to the base. The talk starts on reaching X-2 and sets `D9` (mission 14 offered) | Seen in a scratch emulator, flags set by hand |
| Some of missions 8 to 12 reported | Mission 13 becomes active by itself (`D3`, then `D4`) | Seen on reporting; the exact condition is not known |
| `DB` set | Mission 15 can be accepted | From a player; not seen in the test |
| `DE` set | Mission 16 can be accepted at D-2 | From a player; not seen in the test |

### Quests with an item

The item alone does not finish the quest. Bring it to the client **in human form** and talk until the client takes it (sometimes the first talk is only an introduction). That clears the item flag and sets the "done" flag; then report.

Checked 2026-12-25 in a scratch emulator. "Picked up" means the player really touched it. For the client talk the quest and item flags were set by hand, and the player was placed next to the client.

| Quest | Item flag | Item place | Client |
|---|---|---|---|
| 17 | `29C` | A-1, place not known | C-2 (116.3, 57.5) |
| 23 | `29E` | A-2 (63.5, 53), picked up. It is a green bird and flees when approached fast | C-2 (221.5, 55.5) |
| 31 | `2A7` | B-2 (168.5, 29.5), picked up | C-1 (403.5, 94.5) |
| 32 | `2A8` | F-2, place not known | C-1 (73.5, 56.5) |
| 33 | `2A9` | K-1 (214.1, 38.5), picked up | X-1 (50.5, 69.5) |
| 35 | `2AB` | K-3 (97.5, 70.5), seen there; flag from the item table | X-1 (34.5, 69.5), takes all five |
| 35 | `2AC` `2AD` | K-4 (129.5, 32.5) and (169.5, 25.5), picked up | same |
| 35 | `2AE` `2AF` | K-5 (46.5, 69.5) and (37, 32.5), picked up | same |
| 37, 39 | `2B0`, `2B1` | L-1 to L-3, place not known | X-1 (183.5, 45.5) |
| 38, 40 | `2B2`, `2B3` | L-1 to L-3, place not known | X-1 (79, 59.5) |

- Quest 23: the mushroom at A-2 (167.5, 57.5) sets `29F`. It is the wrong thing; the client gives it back.
- Item table: `0x020E7ACC`, u16 per item type (`02 06 00 nn`), gives the flag the item sets. `0x020E7B08` (from type 8) is the flag that hides it, `0x020E7B34` (from type 8) the quest that must be active.
- A client only gives the quest talk in the right state. Old "closed" flags of other quests change what they say, so clear them in tests. Quest 40's client also needs `168` (quest 39 closed).
- Byte `0x02104231` must be 1 for some town clients.
- Not checked by completing them: quests 18 to 22, 24 to 30, 34 and 36.

Mission 3, guardian `9D`: he runs away (`9E` is set) when a transformed player comes within 6 tiles. Going back out to C-1 (255, 55) clears `9E`, and the game says to cancel the transformation before talking.

Mission 16 bosses, Z-2 entry point: `19C` (19, 34), `19D` (27, 82), `19E` (19, 119), `19F` (19, 155), `1A0` (19, 203), `1A1` (19, 263), `1A2` (19, 298), `1A3` (29, 347).

### Scripts

| Address | Meaning |
|---|---|
| `0x0214F2C0` | u32, number of the running mission script (1 to 16; 0 = none) |
| `0x0214F2CF` | Step of the mission script |
| `0x0214EFF7` | Step of the area script |
| `0x020CB508` | Table of 41 mission scripts. 13 and 17 to 40 are empty |
| `0x020CB5AC` | Table of area scripts, by area ID |
| Flag `2F4` | On in human form (seen when changing form). People only talk normally when it is set |
| Flag `2F6` | Set after the first friendly talk with someone; not the human form flag |

## Objects in the ROM

Each area has its own compressed code file (ROM overlay number = area ID + 43, or + 45 from ID 65). It holds a list of object positions (x, 0, y, type; pixels) and a list of 12-byte types. `tools/extract_objects.py` prints them. Type `02 06 00 nn` with nn from 8 is a mission item, `01 05 13` a door, `41 05 5B` a mission character, `41 05 49 nn mm` a townsperson and `41 05 48 nn mm` base crew.

`tests/test_data.py` compares the list with places seen in the game. It needs your own ROM: set `ZX_ROM` to its path.

## Code worth knowing

| Address | What it does |
|---|---|
| `0x02031104` | Returns 1 if the current mission's goal is reached |
| `0x0200908C` | Returns 1 if the mission or quest with flag r0 is active |
| `0x020057BC`, `0x02005790` | Play sound r0. These numbers look like flag numbers (`2A7`, `2A9`) but are not |
| `0x02012164` | Show text r0 |
| `0x020E6ED8`, `0x020E6EF0` | Base crew start and action functions, by nn then mm |
| `0x020E74A0`, `0x020E7544` | The same for townspeople, by nn |
| `0x020317D8`–`0x02031C3E` | Part of the routine that starts mission 1 to 40: sets `0x021042AC`, its flag, and the active bit |

## Reading RAM from a savestate

A BizHawk `.State` file is a zip. Decompress `Core.bin.zst` (Zstandard); in the JP states from BizHawk 2.11, main RAM is the 4 MB at offset `0x78C8BCC`. `tools/extract_doors.py` does this.
