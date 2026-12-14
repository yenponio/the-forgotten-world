# Pixel Pond

A cozy pixel-art fishing and life game. React (Vite) frontend with a Python (Flask) backend.

## Features
- Fishing minigame with 30+ fish across ponds, a river, a lake, a swamp, the ocean and a crystal cave
- Big explorable world: village, beaches, forest, flower fields, rocky peaks and a cave
- Tools: fishing rod, axe (wood), pickaxe (stone and copper ore)
- Day/night cycle, weather, and four seasons
- Character creator, energy, shipping bin, shop, daily forage
- Villagers with dialogue and side quests

## Run locally
Requirements: Python 3.10+ and Node.js 18+.

```bash
# backend (http://127.0.0.1:5001)
pip install -r backend/requirements.txt
python backend/app.py

# frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

On Windows you can also double-click `start.bat`.

## Controls
| Key | Action |
| --- | --- |
| WASD / Arrows | Move (Shift to run) |
| Space | Cast / reel / use tool / talk / interact |
| 1-3, mouse wheel | Switch tools |
| B | Backpack |
| M | Map |
| Esc | Pause menu (save / exit) |
| F | Fullscreen |
