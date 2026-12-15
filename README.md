# 404: THE FORGOTTEN WORLD

*Some things were never meant to be remembered.*

A narrative pixel-art psychological horror game, about 30 minutes long. You wake up in a small room with no memories. The computer on the desk says **WELCOME BACK, PLAYER.** Outside is a quiet snowy town where houses vanish, people repeat themselves, and something called the Null is deleting the world.

Create your own character, then play through seven chapters, three puzzles, a stalking enemy, 13 hidden files, 13 achievements and five endings that depend on the choices you make.

Built with React (Vite) for the interface and canvas rendering, and Python (Flask) for save files. All art, music and sound are original and generated in code; there are no external asset files.

> The earlier cozy game, **Pixel Pond**, lives on the `main` branch. This game is on the `404-forgotten-world` branch.

## Run it

Requirements: Python 3.10+ and Node.js 18+.

```bash
# 1. backend: saves (http://127.0.0.1:5001)
pip install -r backend/requirements.txt
python backend/app.py

# 2. frontend: the game (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in a desktop browser (Chrome, Edge or Firefox). On Windows you can double-click `start.bat` instead.

If the Python server isn't running, the game still works and saves to the browser's localStorage instead.

## Controls

| Key | Action |
|---|---|
| WASD / Arrow keys | Move |
| Shift (hold) | Run |
| E | Interact / examine |
| SPACE / ENTER (or E) | Continue dialogue |
| Arrow keys + ENTER, or 1–4 | Pick an answer |
| Q | Inventory, notes, quest journal, archive |
| ESC | Pause menu (save, load, settings, quit) |
| TAB | Skip a cutscene you have already seen |

Standing in **tall grass** hides you from the Null, unless it is very close and you are moving.

## Character creation

**New Game** opens the character creator before the story starts. Whatever you pick is used by the in-game sprite, dialogue portraits, the child version of you in Block 0 and the ending cinematics, and it is stored in every save.

- **Name:** up to 16 letters and numbers, default PLAYER, with Random Name. Mira, the Null, the terminals, the dev notes and the endings all use it.
- **Body:** male or female, plus 6 skin tones.
- **Hair:** 11 styles (short, long, messy, spiky, curly, ponytail, bob cut, side part, medium, bun, buzz cut) and 12 colors.
- **Eyes:** 4 styles (round, big, narrow, lashes) and 7 colors.
- **Top:** T-shirt, hoodie, long-sleeved, jacket, sweater, uniform or casual shirt.
- **Pants:** jeans, shorts, cargo pants, joggers or trousers.
- **Shoes:** sneakers, boots, casual shoes or high-tops.
- **Colors:** 15 colors each for top, pants and shoes. Every color row also has a custom color picker.
- **Preview:** live and animated, with front, left, back and right views, idle (with blinking) and walking. **Randomize** and **Reset Appearance** change the whole look at once.
- **Starting:** you **Confirm Character** first, then **Start Game**.

Saves made before the creator existed, or with broken character data, load with the default character.

## Chapters

1. **The Awakening:** the starting room, the computer, the locked door.
2. **The Town That Doesn't Exist:** Eli, Mira, a house that disappears, the gate password.
3. **The Corrupted Files:** the forest, the Null, the memory terminals, Unit 07.
4. **System Failure:** the server facility, the truth about the player, Mira's secret, the final chase.
5. **The Town Remembers:** back in the ruined town with the Null walking the streets. Tell five villagers the truth, or let them rest.
6. **Block 0:** a memory of a cabin and a fire. Mira asks whether you would give her your save.
7. **The Last Decision:** the final terminal, with up to five choices.

## Endings

| Ending | How to get it |
|---|---|
| **A: Reboot** | Always available. |
| **B: Delete** | Always available. |
| **C: The Last File** (secret) | Recover all three ORIGIN files and help Unit 07. |
| **D: Her Turn** | In the cabin, say **Yes** when Mira asks for your save, and either hold her hand or have promised to help her in chapter 3. |
| **E: The Keeper** | In chapter 5, tell at least three villagers the truth. |

Your chapter 5 answers also change small parts of endings A and B.

## Systems

- **Save system:** autosave plus 3 manual slots, with Continue and Load. Saves record your position, items, puzzles, chapter and ending flags.
- **Persistent between playthroughs:** achievements, the ending gallery, the memory archive (every file you have ever found) and settings.
- **Settings:** master, music and SFX volume; text speed; fullscreen; screen shake; reduced flashing.
- **The Null:** patrols, detects you by sight within a radius, chases, searches where it lost you, then returns to its patrol. Getting caught sends you back to the last checkpoint.
- **Living world:** villagers walk, sit and sleep, react to you, stare at you, freeze when you come close, remember past conversations, and change as the town decays.
- **Dynamic audio:** music per area and story stage, chase music, positional sound (lamps, servers, terminals, water, the Null), wind, rain, static, whispers, and deliberate silences.

## Testing checklist

This was run as an automated play-through: a headless Edge browser driving the game through its real keyboard input and menus (New Game through all five endings, zero console errors). You can also check by hand:

- [ ] New Game: the character creator opens. Every option changes the preview. An empty name is rejected. Start Game only works after Confirm Character.
- [ ] Your character, with its name, appears in the room, every map, the cabin memory and the endings. It survives saving and loading.
- [ ] Title: Continue, New Game, Load, Settings, Archive, Achievements, Ending Gallery, Controls and Credits all open and close (ESC goes back).
- [ ] Ch.1: the door is locked until you use the computer. The bed, mirror, window, shelf and table can all be examined.
- [ ] Ch.2: meet Mira at the north gate. Get Eli's photograph by asking "Anything for sale?" three times. The Miller house vanishes; take fragment 1 and every villager stares.
- [ ] Puzzle 2: the noticeboard, memorial stone (E _ _ A), Anna, the mailbox drawing and Eli all point to the gate password **ELLA**. A wrong name is rejected.
- [ ] Ch.3: the Null sighting. Taking the music box starts a chase; hide or outrun it (RUN). Return the box to Unit 07 (MERCY). Getting caught respawns you at the checkpoint.
- [ ] Puzzle 1: the terminals must go SUN, MOON, STAR (clues: the carved tree, Nell's rhyme, Unit 07's song). The wrong order resets the puzzle and alerts the Null.
- [ ] Ch.4: the Null at the end of the corridor; the save manager reveals the truth; the admin terminal holds MIRA.SAV.
- [ ] Puzzle 3: the locker code is **0404** (DEV LOG 01), which gives the ROOT key. The hidden ORIGIN files are in rack 26, the recycle bin terminal and the office bin. There is a secret room behind the loose admin panel.
- [ ] The final chase: reach the core door and survive the 2-second authorization.
- [ ] Ch.5: the core sends you back to town. Your house is locked until all five villagers (Eli, Anna, Nell, Tom, Benny) have answered. Telling Anna and Tom the truth gives their faces back. Mira then waits by your house.
- [ ] Ch.6: the cabin memory plays, Mira asks two questions, the crayon drawing is a hidden file, and the fire leads to the final room.
- [ ] Ch.7: REBOOT gives A, DELETE gives B. RECOVER FILE 404 (C), GIVE MIRA YOUR SAVE (D) and TAKE THE NULL'S PLACE (E) appear only when their conditions are met.
- [ ] Saving and loading: save to a slot from the pause menu, quit, then load it from the title.
- [ ] Settings take effect immediately and are remembered.

## Project layout

```
backend/app.py               Flask API: /api/404/persist, /api/404/slots, /api/404/save/<slot>
frontend/src/f404/
  App404.jsx                 menus, HUD, dialogue, terminal, inventory, saves, endings
  engine.js                  rendering, movement, collision, Null AI, effects, cutscene tools, saving
  scenes.js                  every map's contents, dialogue, puzzles, cinematics and endings
  world.js                   map layouts
  art.js                     all pixel art, drawn in code
  audio.js                   synthesized music, ambience, positional sound and effects
  character.js               character options, randomizer, save-data validation
  CharCreator.jsx            the character creation screen
  story.js                   characters, items, lore files, achievements, endings
  styles404.css              UI styling
```
