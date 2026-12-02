# Windows XP desktop: apps & easter eggs plan

Goal: grow the XP desktop on the main site (`index.html` + `main/`) from a few
shortcuts into a desktop with **18 working classic apps** and a set of easter eggs.

## Status

| Done | File | What |
|---|---|---|
| ✅ | `main/apps/shared.js` | `XP` helpers: inline SVG icons, "My Documents" store (localStorage, with Recycle Bin), menu bar, message box, prompt, Open/Save dialog, `autoSize`, `download`, `pickFile`, program registry (`XP.register` / `XP.launch`) |
| ✅ | `main/apps/chiptune.js` | `Chip` Web Audio engine: 4 **original** chiptune songs, master volume, analyser for visualizations, `Chip.beep()` for sound effects |
| ✅ | `index.html`, `main/script.js`, `main/taskbar.js` | App styles and scripts load in dependency order; desktop shortcuts, program launch, Start menu flyouts, properties, and mute event are wired |
| ✅ | `main/apps/*.js` | All 18 listed apps are implemented; Explorer shares its module across My Computer, My Documents, and Recycle Bin |

## Wiring (do first)

1. `index.html` script order:
   `taskbar.js` → `apps/shared.js` → `apps/chiptune.js` → `apps/eggs.js` → `apps/*.js` → `script.js` → `snake.js`
   (apps only call `openWindow`/`closeWindow` at run time, and `script.js` needs `XP.programs` at boot).
2. Add `<link rel="stylesheet" href="main/apps/apps.css">` for all new styles
   (menu bar, msgbox, file dialog, explorer, each app). Nothing in `desktop.css` covers them yet.
3. `script.js`
   - `apps` entries get an optional `program` (+ `args`); `openApp` calls `XP.launch(program, ...args)`.
   - Desktop icons: My Computer, My Documents, Internet Explorer, Media Player, the existing socials + japanese, Recycle Bin last (icon swaps empty/full on `xp-docs-changed`).
   - Properties dialog: handle programs (no URL).
   - Start menu: left = Internet Explorer + most-used (Notepad, Media Player, Paint, Minesweeper, Solitaire, Japanese) + **All Programs ▶** flyout
     (Accessories ▶ Calculator / Character Map / Command Prompt / Notepad / Paint; Games ▶ Minesweeper / Solitaire;
     Media Player, Messenger, IE, Japanese Practice, Socials ▶). Hover opens flyouts, tap toggles on touch.
     Right = My Documents, My Computer, Control Panel, Help and Support, Run..., Source Code, System Properties.
4. `taskbar.js`: volume tray click dispatches `new CustomEvent('xp-mute', { detail: muted })` (Chip already listens).

## The 18 apps (one file each in `main/apps/`)

1. **Notepad** (`notepad.js`): File/Edit/Format/View menus, New/Open/Save/Save As into My Documents, Word Wrap, status bar (Ln/Col), Time/Date (F5), Find, Download as .txt.
2. **Windows Media Player** (`mediaplayer.js`): playlist of the 4 Chip songs + "Open file…" for local audio/video; play/pause/stop/prev/next, seek, volume; visualizer canvas (bars / scope) from `Chip.analyser` (local files via `MediaElementSource` into `Chip.master`).
3. **Paint** (`paint.js`): pencil, brush, eraser, fill, line, rectangle, ellipse, color picker; 28-color palette; open image, save PNG.
4. **Minesweeper** (`minesweeper.js`): Beginner/Intermediate/Expert, flags, chording, LED counters, smiley button.
5. **Calculator** (`calculator.js`): standard XP calculator, keyboard input, "Cannot divide by zero."
6. **Command Prompt** (`cmd.js`): help, cls, dir, type, echo, ver, date, time, color, title, tree, ping, ipconfig, systeminfo, tasklist, del, start/launch programs, exit + egg commands.
7. **My Computer** (`explorer.js`): XP explorer with blue task pane, address bar, icon view. Virtual tree: C:\ (Program Files → launchable programs, WINDOWS\system32 → dlls, Documents and Settings\csabi), D:\ CD drive, Control Panel.
8. **My Documents** (same explorer): real files from `XP.docs`; open in Notepad, rename, delete to bin, new text file.
9. **Recycle Bin** (same explorer): restore, delete, Empty Recycle Bin.
10. **Internet Explorer** (`ie.js`): toolbar + address bar; home page is an internal "csabi.zip portal"; external URLs load in an iframe with an "open in new window" fallback (many sites refuse framing).
11. **Windows Messenger** (`messenger.js`): contact list + chat windows with canned bot replies; **Nudge** shakes the window with a sound.
12. **Solitaire** (`solitaire.js`): Klondike draw-1, drag & drop (pointer events), double-click to foundation, undo, score, card-cascade win animation.
13. **Task Manager** (`taskmgr.js`): Applications tab (real open windows, End Task closes them), Processes tab (fake + one per window), Performance tab (CPU graph).
14. **Display Properties** (`display.js`): Desktop tab (wallpapers: Bliss + gradients, saved in localStorage); Screen Saver tab (None / Mystify / Starfield / Marquee "csabi.zip" / Leek; idle timer + preview).
15. **Date and Time** (`clock.js`): month calendar + analog clock.
16. **Run…** (`run.js`): runs program names (notepad, calc, cmd, mspaint, iexplore, winmine, sol, taskmgr, wmplayer, charmap, msmsgs, control, winver, …) and secret commands.
17. **Character Map** (`charmap.js`): grids for Latin, Greek, Hiragana, Katakana, box drawing, symbols; Select + Copy.
18. **Help and Support** (`help.js`): topics, tips, and a "Secrets" page with spoiler-blurred hints.

## Easter eggs (`eggs.js` + inside apps)

Keep all character content **original**: own simple SVG chibis, no lyrics, no
real melodies, no official art (an earlier attempt hit an output content
filter, so keep references short).

- **Triple Baka trio (Miku, Teto, Neru)**: small SVG chibis that walk/dance along the taskbar with a speech bubble when clicked.
  - Miku: teal twin-tails, spinning leek. Teto: red drill curls, baguette. Neru: yellow side ponytail, flip phone, never looks up.
  - Triggers: typing `miku` / `teto` / `neru` / `baka` on the desktop (not inside a text field); cmd commands of the same names; Run box.
  - Media Player: playing "Leek Spin Polka" / "Baguette Drill" / "Read Receipts" / "BAKA x3" brings the matching dancer(s).
  - Calculator: result `39` (mi-ku) flashes "ミク", `3939` summons Miku, `401` summons Teto.
  - Birthdays: Aug 31 → Miku walks out with a balloon; Apr 1 → Teto (she started as an April Fools' joke). Date and Time marks both days.
  - Messenger contacts: Miku (online, talks about leeks and 39), Teto (Away – baking), Neru (Busy – texting; replies "…" / "k" / "busy").
  - CD drive D: is labelled `BAKA_X3` with 4 `.cda` tracks that open Media Player.
  - Recycle Bin is seeded with `neru_phone_backup.txt`.
- **Konami code → snake.exe** (already exists in `snake.js`).
- **Minesweeper `xyzzy` + Shift+Enter**: the classic cheat, a top-left pixel shows whether the cell under the cursor is a mine.
- **Notepad `.LOG`**: a file starting with `.LOG` gets a timestamp appended each time it is opened (real Notepad feature).
- **Solitaire Alt+Shift+2**: instant win (cascade animation).
- **BSOD**: `rm -rf /`, `format c:` or `bsod` in cmd/Run, or ending `csrss.exe` / `winlogon.exe` in Task Manager → blue screen, any key reboots.
- **Task Manager**: ending `explorer.exe` hides taskbar + icons for a few seconds, then "restarts" them.
- **cmd extras**: `matrix` (green rain), `color a`, `sudo` ("csabi is not in the sudoers file. This incident will be reported."), `hack`.
- **Messenger Nudge** shakes the chat window.

## Finish

- ✅ Browser validation: all 16 registered app modules launch, Run opens Calculator by alias, minimize works, and app windows maximize at a 390px viewport. Start menu and app-specific interactions were also smoke-checked.
- ✅ Updated the `readme.txt` seed in `shared.js` to describe the implemented apps.
- ⏳ Commit and push to `main`.
