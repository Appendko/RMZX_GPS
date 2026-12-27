# Add a language or a voice

You need a text editor (Notepad is fine) and Chrome or Edge.

## Add a language

1. Copy `lang/en.js` and name the copy with your language code, for example `lang/fr.js`.
2. On its first line, change `"en"` to the same code: `GPS_LANG("fr", {`.
3. Set `name` to the name shown in the menu, and `voice` to the computer voice's language code, for example `fr-FR`.
4. Translate the text on the right of each `:`. Keep these unchanged:
   - the names on the left, such as `go_left`
   - the words in braces, such as `{area}` and `{steps}`
   - the quotation marks and commas
5. Add your code to the list in `lang/languages.js`: `["en", "ja", "zh-TW", "fr"]`.
6. Save the files as UTF-8 and reload `index.html`. Your language is now in the menu.

Lines you leave out appear in English. If your language is missing from the menu, look for a missing quotation mark or comma in your file.

**Translation tip:** the GPS plays short phrases one after another, for example "Go right." "Next:" "Area C-2." Each phrase must make sense on its own.

## Add a voice

The GPS uses your computer's voice until you add audio clips. You can add only some of the clips; the other lines keep the computer voice.

1. Open `voice.html` and choose your language. It lists every line and the file name for it. **Download as spreadsheet** saves the list for a voice actor or a voice program.
2. Record yourself, or make the clips with any voice program. Use one file per line.
3. Save the clips in `audio/<language code>/`. Create the folder if it is not there. The name must match the list exactly, including capital letters:

   | Line | File |
   |---|---|
   | Go left. | `audio/en/go_left.mp3` |
   | Area C-2. | `audio/en/area-C-2.mp3` |

   MP3, WAV, OGG, M4A and WebM all work.
4. In `voice.html`, press **Check clips again**. Lines with a clip show "Found". Press **Play** to hear them.
5. If the GPS page was open, reload it.

**Recording tip:** cut the silence from the start and end of each clip, so the phrases follow each other without long gaps.

If you share your clips, make sure the voice's owner or the voice program's licence allows it.
