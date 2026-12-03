# Interdimensional Monster Center

Your terminal game, rebuilt as an animated website with a Python backend.

## Run it

```bash
pip install -r requirements.txt
python run.py
```

The center opens at http://127.0.0.1:8000 (set `PORT=9000` to change the port, `NO_BROWSER=1` to stop it opening the browser).

## What's in it

The ten menu items from your game are the sidebar. Press `1`-`9` (and `0` for Exit) to jump between them.

| # | Menu item | What it does |
|---|-----------|--------------|
| 1 | Register a monster | Form with live creature preview and skin choice |
| 2 | View all monsters | Glass pods with animated stat bars |
| 3 | Feed a monster | Falling food, chomping, refusal when hunger > 80 |
| 4 | Train a monster | Costs 1 chip, +5 strength and +5 intelligence |
| 5 | Examine monster | Full condition, abilities, skin picker, heal |
| 6 | Monster battle | Animated duel, winner decided by your rule |
| 7 | View inventory | Stock vials |
| 8 | Search monsters | Name, species, dimension, mood, ability, minimum intelligence |
| 9 | Save / load center | Real JSON save, plus autosave on every change |
| 10 | Exit | Saves and closes the center |

The **New day** button advances the day and triggers one of your six strange events on a random monster (escape, duplication, energy loss, evolution, invisibility, time loop), each with its own animation.

### Monsters and skins
Your five monsters (Quantum Hamster, Alien, Temporal Amphibian, Adaptive Slime, Cosmic Bird) are hand-drawn animated SVG creatures with four skins each: default, neon, shadow, golden. Any monster you register gets a generated creature based on its species and name. Skins can be changed in *Examine monster*.

## Your rules, unchanged
- Feeding: above 80 hunger the monster may refuse (50%); refused food is not used. Otherwise energy +5 and hunger -(amount // 5).
- Training: 1 chip, +5 strength, +5 intelligence.
- Healing: health < 20 uses 5 medicine for +10 health; energy < 20 uses 2 energy cells for +4 energy; hunger > 20 means "has to be fed".
- Battle: average of health, strength and intelligence; if the stats differ by 15 or less on average it is a coin flip.
- Events: same six events and the same effects as `Monsters.py`.

## Backend improvements
- `strenght` is now `strength`; one monster store replaces the duplicated `Names` list.
- Stats live behind validated properties and are clamped (health, energy, hunger 0-100).
- Custom exceptions (`MonsterNotFound`, `DuplicateMonster`, `InvalidStat`, `InsufficientResources`, `NoMonsters`, `SameMonster`, `SaveNotFound`) become clear JSON errors instead of crashes.
- Registration validates every field; IDs are generated automatically (`M006`, ...) and can't collide. Duplicated monsters always get a free ID and name.
- Real save/load with atomic writes; a broken save can't corrupt the center.
- The game logic (`app/center.py`) is separate from the web layer (`app/api.py`) and covered by 42 tests.

## Layout
```
run.py                 start the site
app/center.py          the game rules (your Monsters.py logic)
app/models.py          Monster class with validated stats
app/errors.py          custom exceptions
app/storage.py         JSON save files
app/api.py             FastAPI routes under /api (docs at /api/docs)
static/                the website (plain HTML, CSS and JavaScript, no build step)
static/js/art.js       the monster drawings and skins
tests/                 pytest suite
saves/                 your save files (created automatically)
```

Run the tests with `pip install -r requirements-dev.txt && python -m pytest`.

## Choices to know about
- The **New day** button and the day counter are new: your `main` never called the strange events, so this is where they happen.
- Battles are animated, but the result is still decided by your rule, not by the animation.
- Mutation serum is in the inventory like in your code, but no action uses it yet.
- The page loads two fonts from Google Fonts; offline it falls back to system fonts.
