"""Pixel Pond - fishing game backend (Flask).

Serves the fish catalog, decides which fish bites, and keeps the save file.
Run:  python app.py   ->  http://127.0.0.1:5001
"""
import json
import random
import threading
import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

BASE = Path(__file__).resolve().parent
SAVE_FILE = BASE / "save.json"
DIST = BASE.parent / "frontend" / "dist"

app = Flask(__name__, static_folder=None)
LOCK = threading.Lock()

# ---------------------------------------------------------------------------
# Fish catalog
#   hours: [start, end) in 24h clock, values past 24 mean after midnight
#   weather: which weather the fish appears in
#   min_depth: 0..1, how far from shore the bobber must land
#   weight: relative rarity (higher = more common)
#   behavior: how it moves in the reeling minigame
# ---------------------------------------------------------------------------
FISH = [
    dict(id="bluegill", name="Bluegill", shape="round", price=30, difficulty=18,
         behavior="smooth", hours=[6, 19], weather=["sun", "rain"], min_depth=0.0, weight=10,
         size=[10, 25], desc="A friendly little panfish. Bites at almost anything.",
         colors=dict(b="#4f7fb8", l="#e8c95a", f="#3a5f8f", d="#2f4f7a")),
    dict(id="perch", name="Yellow Perch", shape="fish", price=45, difficulty=30,
         behavior="dart", hours=[6, 20], weather=["sun", "rain"], min_depth=0.0, weight=9,
         size=[15, 35], desc="Striped and jumpy. Hangs around the dock posts.",
         colors=dict(b="#c9b23c", l="#f1e7a8", f="#e0742c", d="#4d5a2a")),
    dict(id="carp", name="Mud Carp", shape="fish", price=40, difficulty=24,
         behavior="sinker", hours=[6, 26], weather=["sun", "rain"], min_depth=0.0, weight=8,
         size=[25, 60], desc="Lazy bottom-feeder. Likes to dive when hooked.",
         colors=dict(b="#9a7a44", l="#d6c08a", f="#7a5a2e", d="#7d6236")),
    dict(id="pumpkinseed", name="Pumpkinseed", shape="round", price=35, difficulty=22,
         behavior="floater", hours=[6, 19], weather=["sun"], min_depth=0.0, weight=8,
         size=[8, 20], desc="Sunbathes near the surface on clear days.",
         colors=dict(b="#d98a3a", l="#f3d071", f="#5e8f5a", d="#3c7fa0")),
    dict(id="trout", name="Rainbow Trout", shape="fish", price=70, difficulty=45,
         behavior="mixed", hours=[6, 19], weather=["sun"], min_depth=0.2, weight=6,
         size=[25, 55], desc="Shimmers pink in the light. A strong swimmer.",
         colors=dict(b="#7f9e8a", l="#f0d8d0", f="#6b8a76", d="#e06a8a")),
    dict(id="catfish", name="Whisker Catfish", shape="long", price=120, difficulty=58,
         behavior="sinker", hours=[6, 24], weather=["rain"], min_depth=0.3, weight=4,
         size=[40, 110], desc="Comes out to feed when rain muddies the water.",
         colors=dict(b="#5a5a48", l="#b7b08e", f="#3f3f32", d="#4a4a3a")),
    dict(id="pike", name="River Pike", shape="long", price=110, difficulty=64,
         behavior="dart", hours=[6, 20], weather=["sun", "rain"], min_depth=0.5, weight=3,
         size=[45, 100], desc="An ambush hunter lurking in deeper water.",
         colors=dict(b="#6d8f3a", l="#dfe3b0", f="#8a6a2a", d="#a8c25a")),
    dict(id="eel", name="Night Eel", shape="eel", price=90, difficulty=70,
         behavior="smooth", hours=[16, 26], weather=["rain"], min_depth=0.4, weight=3,
         size=[50, 120], desc="Slippery. Only shows up on rainy evenings.",
         colors=dict(b="#3f4a3a", l="#8a9a6a", f="#2e3a2a", d="#2e3a2a")),
    dict(id="ghostfin", name="Ghostfin", shape="fish", price=180, difficulty=75,
         behavior="dart", hours=[6, 26], weather=["rain"], min_depth=0.5, weight=1.5,
         size=[20, 45], desc="Pale as mist. Rarely seen outside of a downpour.",
         colors=dict(b="#cfe3ee", l="#ffffff", f="#9ec4d8", d="#a0bcd0")),
    dict(id="moonfish", name="Lantern Moonfish", shape="round", price=250, difficulty=80,
         behavior="floater", hours=[20, 26], weather=["sun", "rain"], min_depth=0.6, weight=1.2,
         size=[15, 40], desc="Its belly glows faintly. Rises only at night.",
         colors=dict(b="#3c3f7a", l="#f5eaa0", f="#f5d64a", d="#6a6fc0")),
    dict(id="sturgeon", name="Old Sturgeon", shape="long", price=300, difficulty=85,
         behavior="sinker", hours=[6, 19], weather=["sun", "rain"], min_depth=0.75, weight=0.8,
         size=[90, 200], desc="Older than the village. Lives in the deepest part of the lake.",
         colors=dict(b="#6f6a64", l="#c9c3b8", f="#4c4844", d="#e8e2d8")),
    dict(id="koi", name="Golden Koi", shape="fish", price=800, difficulty=95,
         behavior="mixed", hours=[6, 26], weather=["sun"], min_depth=0.85, weight=0.25,
         size=[40, 90], desc="Legendary. Some say it grants good luck to whoever lands it.",
         colors=dict(b="#f2b62c", l="#fff1b8", f="#e8762a", d="#ffffff"), legendary=True),
    # --- junk -------------------------------------------------------------
    dict(id="boot", name="Old Boot", shape="boot", price=2, difficulty=0, trash=True,
         behavior="smooth", hours=[0, 48], weather=["sun", "rain"], min_depth=0, weight=4,
         size=[25, 30], desc="Someone lost this a long time ago.",
         colors=dict(b="#5a3b25", l="#2f2018", d="#3a2618", f="#5a3b25")),
    dict(id="seaweed", name="Lake Weed", shape="weed", price=6, difficulty=0, trash=True,
         behavior="smooth", hours=[0, 48], weather=["sun", "rain"], min_depth=0, weight=5,
         size=[20, 60], desc="Slimy, but useful for something... probably.",
         colors=dict(b="#3f8f4a", l="#3f8f4a", d="#2f6f3a", f="#3f8f4a")),
    dict(id="can", name="Rusty Can", shape="can", price=1, difficulty=0, trash=True,
         behavior="smooth", hours=[0, 48], weather=["sun", "rain"], min_depth=0, weight=3,
         size=[10, 12], desc="Please don't litter in the lake.",
         colors=dict(b="#9aa3ad", l="#c9d0d6", d="#b8423a", f="#f0f0f0")),
]
FISH += [
    dict(id="sardine", name="Silver Sardine", shape="fish", price=25, difficulty=20,
         behavior="dart", hours=[6, 26], weather=["sun", "rain"], min_depth=0.0, weight=10,
         size=[10, 22], desc="Travels in shimmering schools near the beach.",
         colors=dict(b="#8fa8c0", l="#e8f0f5", f="#6a8aa8", d="#4a6a8a")),
    dict(id="flounder", name="Sand Flounder", shape="round", price=60, difficulty=35,
         behavior="sinker", hours=[6, 20], weather=["sun", "rain"], min_depth=0.1, weight=7,
         size=[25, 50], desc="Flat as a pancake. Hides under the sand.",
         colors=dict(b="#b09a72", l="#e8dcc0", f="#8a7550", d="#6a5a40")),
    dict(id="snapper", name="Red Snapper", shape="fish", price=90, difficulty=45,
         behavior="mixed", hours=[6, 19], weather=["sun", "rain"], min_depth=0.2, weight=5,
         size=[30, 70], desc="Bright red and full of fight.",
         colors=dict(b="#d8504a", l="#f8c0b0", f="#b83a34", d="#a83a34")),
    dict(id="puffer", name="Puffer Fish", shape="round", price=150, difficulty=60,
         behavior="floater", hours=[12, 16], weather=["sun"], min_depth=0.3, weight=3,
         size=[10, 30], desc="Puffs up when scared. Only out on sunny afternoons.",
         colors=dict(b="#e8d06a", l="#fff6c8", f="#c8a83a", d="#8a7a3a")),
    dict(id="tuna", name="Bluefin Tuna", shape="fish", price=180, difficulty=70,
         behavior="smooth", hours=[6, 19], weather=["sun", "rain"], min_depth=0.5, weight=3,
         size=[60, 150], desc="A powerful swimmer from the open sea. Cast far!",
         colors=dict(b="#2a4a7a", l="#d8e0e8", f="#e8c83a", d="#1a3a6a")),
    dict(id="marlin", name="Storm Marlin", shape="long", price=900, difficulty=95,
         behavior="dart", hours=[6, 26], weather=["rain"], min_depth=0.85, weight=0.25,
         size=[150, 300], desc="Legendary. Rides in with the storms, far past the pier.",
         colors=dict(b="#3a5a9a", l="#c8d8f0", f="#2a3a6a", d="#8ab0e8"), legendary=True),
]

FISH += [
    # --- Misty Lake ---
    dict(id="whitefish", name="Lake Whitefish", shape="fish", price=55, difficulty=30,
         behavior="smooth", hours=[6, 20], weather=["sun", "rain"], min_depth=0.1, weight=8,
         size=[25, 50], desc="Silvery and calm. Common in the misty lake.",
         colors=dict(b="#c8d0d8", l="#f4f6f8", f="#9aa8b4", d="#8a98a8")),
    dict(id="salmon", name="Silver Salmon", shape="fish", price=130, difficulty=55,
         behavior="mixed", hours=[6, 19], weather=["sun", "rain"], min_depth=0.4, weight=4,
         size=[50, 90], desc="Strong and stubborn. Puts up a real fight.",
         colors=dict(b="#8a9aa8", l="#f0c8c0", f="#6a7a88", d="#d87a6a")),
    dict(id="char", name="Crystal Char", shape="fish", price=400, difficulty=85,
         behavior="floater", hours=[19, 26], weather=["sun", "rain"], min_depth=0.7, weight=0.8,
         size=[30, 60], desc="Glitters like ice under the moon. Only at night.",
         colors=dict(b="#5ab8c8", l="#e8fbff", f="#3a8aa8", d="#bff0ff")),
    # --- Mossy Swamp ---
    dict(id="mudskipper", name="Mudskipper", shape="round", price=40, difficulty=25,
         behavior="dart", hours=[6, 26], weather=["sun", "rain"], min_depth=0.0, weight=9,
         size=[8, 18], desc="Can walk on mud! Quite the character.",
         colors=dict(b="#7a6a4a", l="#c8b88a", f="#5a4a2a", d="#4a8ab0")),
    dict(id="snakehead", name="Swamp Snakehead", shape="eel", price=140, difficulty=62,
         behavior="dart", hours=[6, 24], weather=["sun", "rain"], min_depth=0.3, weight=3,
         size=[40, 90], desc="Aggressive and toothy. Lurks in murky pools.",
         colors=dict(b="#4a5a3a", l="#a8b080", f="#2a3a2a", d="#6a7a3a")),
    dict(id="gar", name="Ancient Gar", shape="long", price=500, difficulty=90,
         behavior="sinker", hours=[18, 26], weather=["rain"], min_depth=0.5, weight=0.6,
         size=[80, 180], desc="Legendary. A living fossil from the deep swamp.",
         colors=dict(b="#5a6a4a", l="#c8c8a0", f="#3a4a2a", d="#8a9a6a"), legendary=True),
    # --- Crystal Cave ---
    dict(id="blindfish", name="Cave Blindfish", shape="fish", price=80, difficulty=40,
         behavior="smooth", hours=[0, 48], weather=["sun", "rain"], min_depth=0.0, weight=8,
         size=[8, 20], desc="Pale and eyeless. Never seen the sun.",
         colors=dict(b="#e8d8d8", l="#fff4f4", f="#d8b8c0", d="#d0c0c8")),
    dict(id="glowsquid", name="Glow Jellyfin", shape="round", price=220, difficulty=70,
         behavior="floater", hours=[0, 48], weather=["sun", "rain"], min_depth=0.0, weight=3,
         size=[10, 30], desc="Softly glows blue in the dark cave pool.",
         colors=dict(b="#3a6ad8", l="#9ae0ff", f="#6af0ff", d="#c8f8ff")),
    dict(id="angler", name="Crystal Angler", shape="round", price=650, difficulty=92,
         behavior="mixed", hours=[0, 48], weather=["sun", "rain"], min_depth=0.0, weight=0.7,
         size=[25, 60], desc="Legendary. Its lure shines like a gemstone.",
         colors=dict(b="#3a2a4a", l="#8a6ab0", f="#f0e060", d="#7ad8e8"), legendary=True),
]

# --- Forage (picked up from the ground, never fished) ---
FISH += [
    dict(id="shell", name="Spiral Shell", shape="shell", price=20, forage=True,
         desc="Washed up on the beach. Hold it to your ear!",
         colors=dict(b="#c88a6a", l="#f8e0d0", d="#a8604a", f="#f8e0d0")),
    dict(id="coral", name="Pink Coral", shape="coral", price=40, forage=True,
         desc="A piece of coral from the reef.",
         colors=dict(b="#f07890", l="#ffb0c0", d="#d8c8a0", f="#f07890")),
    dict(id="berry", name="Wild Berries", shape="berry", price=15, forage=True, edible=True,
         desc="Sweet and juicy. A tasty snack.",
         colors=dict(b="#7a3ab8", l="#c8a0f0", d="#4a2a7a", f="#4f9a3c")),
    dict(id="mushroom", name="Forest Mushroom", shape="mushroom", price=35, forage=True, edible=True,
         desc="An earthy mushroom from the shady woods.",
         colors=dict(b="#c84a3a", l="#fff0e0", d="#e8d8c0", f="#c84a3a")),
    dict(id="daffodil", name="Daffodil", shape="flower", price=25, forage=True,
         desc="A cheerful spring flower.",
         colors=dict(b="#ffe060", l="#ffe060", d="#f0a020", f="#4f9a3c")),
    dict(id="quartz", name="Cave Quartz", shape="crystal", price=50, forage=True,
         desc="A clear crystal found deep in the cave.",
         colors=dict(b="#b8e8f8", l="#ffffff", d="#7ab8d8", f="#b8e8f8")),
]
for _f in FISH:
    if _f.get("forage"):
        _f.update(difficulty=0, behavior="smooth", hours=[0, 48], weather=["sun", "rain"],
                  min_depth=9, weight=0, size=[1, 1])

SEASONS = ["spring", "summer", "fall", "winter"]
FISH_SEASONS = {
    "pumpkinseed": ["summer", "fall"], "trout": ["spring", "fall"], "salmon": ["fall"],
    "puffer": ["summer"], "tuna": ["summer", "winter"], "eel": ["spring", "fall"],
    "moonfish": ["fall", "winter"], "whitefish": ["winter", "spring"], "char": ["winter"],
    "koi": ["spring", "summer"], "marlin": ["summer", "fall"], "snakehead": ["summer"],
    "mudskipper": ["spring", "summer", "fall"], "sardine": ["spring", "summer", "fall"],
    "flounder": ["spring", "summer", "winter"], "pike": ["fall", "winter", "spring"],
}
for _f in FISH:
    _f["seasons"] = FISH_SEASONS.get(_f["id"], SEASONS)


def season_of(day):
    return SEASONS[((day - 1) // 28) % 4]


AREAS = {
    "bluegill": ["pond", "lake"], "pumpkinseed": ["pond"], "catfish": ["pond", "lake", "swamp"],
    "moonfish": ["pond"], "koi": ["pond"],
    "perch": ["pond", "river", "lake"], "carp": ["pond", "river", "swamp"],
    "whitefish": ["lake"], "salmon": ["lake"], "char": ["lake"],
    "mudskipper": ["swamp"], "snakehead": ["swamp"], "gar": ["swamp"],
    "blindfish": ["cave"], "glowsquid": ["cave"], "angler": ["cave"],
    "trout": ["river"], "pike": ["river"], "eel": ["river"],
    "ghostfin": ["river"], "sturgeon": ["river"],
    "sardine": ["ocean"], "flounder": ["ocean"], "snapper": ["ocean"],
    "puffer": ["ocean"], "tuna": ["ocean"], "marlin": ["ocean"],
}
for _f in FISH:
    if _f.get("forage"):
        _f["areas"] = []
        continue
    _f["areas"] = AREAS.get(_f["id"], ["pond", "river", "ocean", "lake", "swamp"])
    # river water is shallower, so river fish need less depth
    if _f["areas"] == ["river"]:
        _f["min_depth"] = round(_f["min_depth"] * 0.8, 2)

FISH_BY_ID = {f["id"]: f for f in FISH}

PENDING = {}  # token -> {fish_id, size}


def new_save():
    return dict(day=1, weather="sun", gold=0, inventory=[], collection={},
                total_caught=0, total_earned=0,
                resources=dict(wood=0, stone=0, ore=0), world={},
                name="Farmer", look={}, shipped=[], foraged=[], rod=0,
                quests={}, quest_start={}, crafted={}, objects=[], stories={})


def load():
    if SAVE_FILE.exists():
        try:
            data = json.loads(SAVE_FILE.read_text(encoding="utf-8"))
            return {**new_save(), **data}
        except (json.JSONDecodeError, OSError):
            pass
    return new_save()


def store(state):
    tmp = SAVE_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=2), encoding="utf-8")
    tmp.replace(SAVE_FILE)


def public(f):
    return {k: v for k, v in f.items()}


def is_trash(f):
    return bool(f.get("trash"))


# ---------------------------------------------------------------------------
# API
# ---------------------------------------------------------------------------
@app.get("/api/state")
def get_state():
    with LOCK:
        return jsonify({**load(), "has_save": SAVE_FILE.exists()})


@app.post("/api/save")
def save_game():
    data = request.get_json(silent=True) or {}
    with LOCK:
        state = load()
        state["player"] = {k: data.get(k) for k in ("minutes", "x", "y", "dir", "tool", "energy")}
        store(state)
    return jsonify(ok=True)


@app.get("/api/fish")
def get_fish():
    return jsonify([public(f) for f in FISH])


@app.post("/api/cast")
def cast():
    data = request.get_json(silent=True) or {}
    hour = float(data.get("hour", 12))
    depth = max(0.0, min(1.0, float(data.get("depth", 0))))
    area = data.get("area", "pond")

    with LOCK:
        st = load()
        weather = st["weather"]
        season = season_of(st["day"])

    trash_chance = 0.15 - 0.09 * depth
    if random.random() < trash_chance:
        pool = [f for f in FISH if is_trash(f)]
    else:
        pool = [f for f in FISH
                if not is_trash(f)
                and not f.get("forage")
                and season in f["seasons"]
                and area in f["areas"]
                and f["hours"][0] <= hour < f["hours"][1]
                and weather in f["weather"]
                and depth >= f["min_depth"]]
        if not pool:
            pool = [f for f in FISH if is_trash(f)]

    # deeper casts favour fish that need deep water
    weights = [f["weight"] * (1 + 3 * depth * f["min_depth"]) for f in pool]
    fish = random.choices(pool, weights=weights)[0]

    lo, hi = fish["size"]
    t = random.random() ** 1.6
    t = min(1.0, t + depth * 0.2 * random.random())
    size = round(lo + (hi - lo) * t, 1)

    token = uuid.uuid4().hex
    with LOCK:
        if len(PENDING) > 100:
            PENDING.clear()
        PENDING[token] = dict(fish_id=fish["id"], size=size)

    return jsonify(token=token, fish=public(fish))


@app.post("/api/catch")
def catch():
    data = request.get_json(silent=True) or {}
    token = data.get("token")
    perfect = bool(data.get("perfect"))

    with LOCK:
        pending = PENDING.pop(token, None)
        if not pending:
            return jsonify(error="No fish on the line."), 404

        fish = FISH_BY_ID[pending["fish_id"]]
        size = pending["size"]
        lo, hi = fish["size"]
        size_factor = 1 + 0.5 * ((size - lo) / (hi - lo) if hi > lo else 0)
        perfect = perfect and not is_trash(fish)
        price = max(1, round(fish["price"] * size_factor * (1.25 if perfect else 1)))

        state = load()
        item = dict(uid=uuid.uuid4().hex[:10], fish_id=fish["id"], size=size,
                    perfect=perfect, price=price, day=state["day"])
        state["inventory"].append(item)

        entry = state["collection"].setdefault(fish["id"], dict(count=0, best_size=0))
        first = entry["count"] == 0
        record = size > entry["best_size"] and not first
        entry["count"] += 1
        entry["best_size"] = max(entry["best_size"], size)
        state["total_caught"] += 1
        store(state)

    return jsonify(item=item, fish=public(fish), first_catch=first,
                   new_record=record, state=state)


@app.post("/api/sell")
def sell():
    data = request.get_json(silent=True) or {}
    uids = data.get("uids")
    with LOCK:
        state = load()
        if uids:
            wanted = set(uids)
            sold = [i for i in state["inventory"] if i["uid"] in wanted]
        else:
            sold = list(state["inventory"])
        sold_ids = {i["uid"] for i in sold}
        earned = sum(i["price"] for i in sold)
        state["inventory"] = [i for i in state["inventory"] if i["uid"] not in sold_ids]
        state["gold"] += earned
        state["total_earned"] += earned
        store(state)
    return jsonify(earned=earned, sold=len(sold), state=state)


RESOURCE_PRICE = {"wood": 2, "stone": 1, "ore": 8}


@app.post("/api/gather")
def gather():
    data = request.get_json(silent=True) or {}
    item = data.get("item")
    tile = data.get("tile")
    if item not in RESOURCE_PRICE or tile not in ("g", "S"):
        return jsonify(error="bad request"), 400
    x, y = int(data.get("x", -1)), int(data.get("y", -1))
    amount = max(0, min(5, int(data.get("amount", 1))))
    with LOCK:
        state = load()
        state["resources"][item] = state["resources"].get(item, 0) + amount
        state["world"][f"{x},{y}"] = tile
        store(state)
    return jsonify(state)


@app.post("/api/eat")
def eat():
    uid = (request.get_json(silent=True) or {}).get("uid")
    with LOCK:
        state = load()
        item = next((i for i in state["inventory"] if i["uid"] == uid), None)
        if not item:
            return jsonify(error="Item not found."), 404
        fish = FISH_BY_ID.get(item["fish_id"])
        if not fish or is_trash(fish) or (fish.get("forage") and not fish.get("edible")):
            return jsonify(error="You can't eat that!"), 400
        state["inventory"] = [i for i in state["inventory"] if i["uid"] != uid]
        store(state)
    energy = max(8, min(60, round(item["price"] * 0.35)))
    return jsonify(energy=energy, state=state)


@app.post("/api/sell_resource")
def sell_resource():
    item = (request.get_json(silent=True) or {}).get("item")
    if item not in RESOURCE_PRICE:
        return jsonify(error="bad request"), 400
    with LOCK:
        state = load()
        count = state["resources"].get(item, 0)
        earned = count * RESOURCE_PRICE[item]
        state["resources"][item] = 0
        state["gold"] += earned
        state["total_earned"] += earned
        store(state)
    return jsonify(earned=earned, state=state)


@app.post("/api/forage")
def forage():
    data = request.get_json(silent=True) or {}
    fish = FISH_BY_ID.get(data.get("id"))
    key = str(data.get("key", ""))[:40]
    if not fish or not fish.get("forage") or not key:
        return jsonify(error="bad request"), 400
    with LOCK:
        state = load()
        if key in state["foraged"]:
            return jsonify(error="Already picked."), 409
        state["foraged"].append(key)
        item = dict(uid=uuid.uuid4().hex[:10], fish_id=fish["id"], size=0, perfect=False,
                    price=fish["price"], day=state["day"])
        state["inventory"].append(item)
        entry = state["collection"].setdefault(fish["id"], dict(count=0, best_size=0))
        entry["count"] += 1
        store(state)
    return jsonify(item=item, fish=public(fish), state=state)


@app.post("/api/ship")
def ship():
    data = request.get_json(silent=True) or {}
    uids = data.get("uids")
    resource = data.get("resource")
    with LOCK:
        state = load()
        if resource in RESOURCE_PRICE:
            n = state["resources"].get(resource, 0)
            if n:
                state["shipped"].append(dict(name=f"{n} {resource}", price=n * RESOURCE_PRICE[resource]))
                state["resources"][resource] = 0
        else:
            wanted = set(uids) if uids else None
            keep = []
            for i in state["inventory"]:
                if wanted is None or i["uid"] in wanted:
                    state["shipped"].append(dict(name=FISH_BY_ID[i["fish_id"]]["name"], price=i["price"]))
                else:
                    keep.append(i)
            state["inventory"] = keep
        store(state)
    return jsonify(state)


SHOP = {
    "rod1": dict(price=500, rod=1), "rod2": dict(price=2000, rod=2),
    "bread": dict(price=30, energy=30), "tonic": dict(price=120, energy=100),
}


@app.post("/api/buy")
def buy():
    key = (request.get_json(silent=True) or {}).get("item")
    item = SHOP.get(key)
    if not item:
        return jsonify(error="Unknown item."), 400
    with LOCK:
        state = load()
        if state["gold"] < item["price"]:
            return jsonify(error="Not enough gold."), 400
        if "rod" in item and state.get("rod", 0) != item["rod"] - 1:
            return jsonify(error="Upgrade not available."), 400
        state["gold"] -= item["price"]
        if "rod" in item:
            state["rod"] = item["rod"]
        store(state)
    return jsonify(state=state, energy=item.get("energy", 0))


# ---------------------------------------------------------------- crafting
RECIPES = {
    "chest": dict(name="Chest", cost=dict(wood=40), desc="Stores up to 36 items."),
    "campfire": dict(name="Campfire", cost=dict(wood=10, stone=10), desc="Cozy fire that glows at night."),
    "lantern": dict(name="Copper Lantern", cost=dict(wood=5, ore=3), desc="Lamp post that lights the night."),
    "bench": dict(name="Stone Bench", cost=dict(stone=20), desc="A nice spot to sit by the water."),
}
CHEST_SIZE = 36


@app.get("/api/recipes")
def recipes():
    return jsonify([dict(id=k, **v) for k, v in RECIPES.items()])


@app.post("/api/craft")
def craft():
    key = (request.get_json(silent=True) or {}).get("recipe")
    r = RECIPES.get(key)
    if not r:
        return jsonify(error="Unknown recipe."), 400
    with LOCK:
        state = load()
        res = state["resources"]
        if any(res.get(k, 0) < n for k, n in r["cost"].items()):
            return jsonify(error="Not enough materials."), 400
        for k, n in r["cost"].items():
            res[k] -= n
        state["crafted"][key] = state["crafted"].get(key, 0) + 1
        store(state)
    return jsonify(state)


@app.post("/api/place")
def place():
    body = request.get_json(silent=True) or {}
    kind, x, y = body.get("kind"), body.get("x"), body.get("y")
    if kind not in RECIPES or not isinstance(x, int) or not isinstance(y, int):
        return jsonify(error="Bad request."), 400
    with LOCK:
        state = load()
        if state["crafted"].get(kind, 0) < 1:
            return jsonify(error="You don't have one."), 400
        if any(o["x"] == x and o["y"] == y for o in state["objects"]):
            return jsonify(error="Something is already there."), 400
        state["crafted"][kind] -= 1
        state["objects"].append(dict(id=uuid.uuid4().hex[:8], kind=kind, x=x, y=y, items=[]))
        store(state)
    return jsonify(state)


@app.post("/api/pickup_obj")
def pickup_obj():
    oid = (request.get_json(silent=True) or {}).get("id")
    with LOCK:
        state = load()
        obj = next((o for o in state["objects"] if o["id"] == oid), None)
        if not obj:
            return jsonify(error="Not found."), 404
        if obj["items"]:
            return jsonify(error="Empty the chest first."), 400
        state["objects"].remove(obj)
        state["crafted"][obj["kind"]] = state["crafted"].get(obj["kind"], 0) + 1
        store(state)
    return jsonify(state)


@app.post("/api/chest")
def chest():
    body = request.get_json(silent=True) or {}
    oid, uid, to = body.get("id"), body.get("uid"), body.get("to")
    with LOCK:
        state = load()
        obj = next((o for o in state["objects"] if o["id"] == oid and o["kind"] == "chest"), None)
        if not obj:
            return jsonify(error="Chest not found."), 404
        src, dst = (state["inventory"], obj["items"]) if to == "chest" else (obj["items"], state["inventory"])
        item = next((i for i in src if i["uid"] == uid), None)
        if not item:
            return jsonify(error="Item not found."), 404
        if to == "chest" and len(dst) >= CHEST_SIZE:
            return jsonify(error="The chest is full."), 400
        src.remove(item)
        dst.append(item)
        store(state)
    return jsonify(state)


@app.post("/api/sleep")
def sleep():
    with LOCK:
        state = load()
        earned = sum(i["price"] for i in state.get("shipped", []))
        state["gold"] += earned
        state["total_earned"] += earned
        state["shipped"] = []
        state["foraged"] = []
        state["day"] += 1
        state.pop("player", None)
        state["weather"] = "rain" if random.random() < 0.3 else "sun"
        # about half of the stumps grow back into trees overnight
        for key, tile in list(state["world"].items()):
            if tile == "S" and random.random() < 0.5:
                del state["world"][key]
        store(state)
    return jsonify({**state, "shipped_earned": earned})


@app.post("/api/reset")
def reset():
    data = request.get_json(silent=True) or {}
    with LOCK:
        state = new_save()
        state["name"] = str(data.get("name") or "Farmer")[:16]
        if isinstance(data.get("look"), dict):
            state["look"] = {k: int(v) for k, v in data["look"].items() if isinstance(v, int)}
        store(state)
        PENDING.clear()
    return jsonify(state)


# ---------------------------------------------------------------------------
# Side quests given by villagers
# ---------------------------------------------------------------------------
QUESTS = {
    "q_first": dict(giver="rosa", title="Welcome to Willow Village", desc="Catch 3 fish.",
                    kind="catch_total", goal=3, reward=150),
    "q_legend": dict(giver="rosa", title="Grandpa's Legend", desc="Catch any legendary fish.",
                     kind="legendary", goal=1, reward=2000, requires="q_first"),
    "q_trout": dict(giver="ben", title="Ben's Favorite", desc="Bring Ben a Rainbow Trout from the river.",
                    kind="item", item="trout", goal=1, reward=300),
    "q_forage": dict(giver="lily", title="Nature's Gifts", desc="Bring Lily 3 forage items.",
                     kind="forage_any", goal=3, reward=150),
    "q_shell": dict(giver="pip", title="Pip's Treasure", desc="Find Pip a Spiral Shell on the beach.",
                    kind="item", item="shell", goal=1, reward=100),
    "q_stone": dict(giver="mae", title="A New Oven", desc="Bring Mae 15 stone.",
                    kind="resource", item="stone", goal=15, reward=180),
    "q_wood": dict(giver="theo", title="Bridge Repairs", desc="Bring Theo 30 wood.",
                   kind="resource", item="wood", goal=30, reward=250),
    "q_ore": dict(giver="grit", title="Copper Fever", desc="Bring Grit 5 copper ore.",
                  kind="resource", item="ore", goal=5, reward=400),
    "q_nora": dict(giver="nora", title="A Taste of the Sea", desc="Bring Nora a Red Snapper from the ocean.",
                   kind="item", item="snapper", goal=1, reward=350),
    "q_kai": dict(giver="kai", title="Fishing Lessons", desc="Show Kai how it's done: catch 10 fish.",
                  kind="catch_total", goal=10, reward=400),
    "q_ivy": dict(giver="ivy", title="Swamp Remedy", desc="Bring Ivy 2 Forest Mushrooms.",
                  kind="item", item="mushroom", goal=2, reward=220),
}


@app.post("/api/story")
def story():
    npc = (request.get_json(silent=True) or {}).get("id")
    if not isinstance(npc, str):
        return jsonify(error="Bad request."), 400
    with LOCK:
        state = load()
        state["stories"][npc] = state["stories"].get(npc, 0) + 1
        store(state)
    return jsonify(state)


def quest_progress(state, qid):
    q = QUESTS[qid]
    kind = q["kind"]
    if kind == "catch_total":
        return state["total_caught"] - state.get("quest_start", {}).get(qid, 0)
    if kind == "legendary":
        return sum(1 for fid in state["collection"] if FISH_BY_ID.get(fid, {}).get("legendary"))
    if kind == "item":
        return sum(1 for i in state["inventory"] if i["fish_id"] == q["item"])
    if kind == "forage_any":
        return sum(1 for i in state["inventory"] if FISH_BY_ID.get(i["fish_id"], {}).get("forage"))
    if kind == "resource":
        return state["resources"].get(q["item"], 0)
    return 0


def quest_list(state):
    out = []
    for qid, q in QUESTS.items():
        status = state.get("quests", {}).get(qid)
        if not status:
            req = q.get("requires")
            status = "available" if not req or state.get("quests", {}).get(req) == "done" else "locked"
        prog = min(q["goal"], quest_progress(state, qid)) if status == "active" else 0
        out.append({**q, "id": qid, "status": status, "progress": prog})
    return out


@app.get("/api/quests")
def get_quests():
    with LOCK:
        return jsonify(quest_list(load()))


@app.post("/api/quest")
def quest_action():
    data = request.get_json(silent=True) or {}
    qid, action = data.get("id"), data.get("action")
    if qid not in QUESTS:
        return jsonify(error="Unknown quest."), 400
    q = QUESTS[qid]
    with LOCK:
        state = load()
        quests = state.setdefault("quests", {})
        if action == "accept":
            if quests.get(qid):
                return jsonify(error="Already accepted."), 400
            if q.get("requires") and quests.get(q["requires"]) != "done":
                return jsonify(error="Not available yet."), 400
            quests[qid] = "active"
            state.setdefault("quest_start", {})[qid] = state["total_caught"]
        elif action == "complete":
            if quests.get(qid) != "active" or quest_progress(state, qid) < q["goal"]:
                return jsonify(error="Not finished yet."), 400
            need = q["goal"]
            if q["kind"] in ("item", "forage_any"):
                keep = []
                for i in state["inventory"]:
                    match = (i["fish_id"] == q.get("item")) if q["kind"] == "item" \
                        else FISH_BY_ID.get(i["fish_id"], {}).get("forage")
                    if match and need > 0:
                        need -= 1
                    else:
                        keep.append(i)
                state["inventory"] = keep
            elif q["kind"] == "resource":
                state["resources"][q["item"]] -= need
            quests[qid] = "done"
            state["gold"] += q["reward"]
            state["total_earned"] += q["reward"]
        else:
            return jsonify(error="Unknown action."), 400
        store(state)
    return jsonify(state=state, quests=quest_list(state))


# Serve the built React app (after `npm run build`) so one server is enough.
# ---------------------------------------------------------------------------
# 404: THE FORGOTTEN WORLD - save slots and persistent progress
# ---------------------------------------------------------------------------
SAVES_404 = Path(__file__).with_name("saves404")
SLOTS_404 = ("auto", "1", "2", "3")


def _read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return default


def _write_json(path, data):
    SAVES_404.mkdir(exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=1), encoding="utf-8")
    tmp.replace(path)


@app.get("/api/404/persist")
def persist_get():
    return jsonify(_read_json(SAVES_404 / "persist.json", {}))


@app.post("/api/404/persist")
def persist_set():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Bad data."), 400
    with LOCK:
        _write_json(SAVES_404 / "persist.json", data)
    return jsonify(ok=True)


@app.get("/api/404/slots")
def slots_404():
    out = []
    for slot in SLOTS_404:
        data = _read_json(SAVES_404 / f"slot_{slot}.json", None)
        out.append(dict(slot=slot, meta=data.get("meta") if data else None))
    return jsonify(out)


@app.get("/api/404/save/<slot>")
def load_404(slot):
    if slot not in SLOTS_404:
        return jsonify(error="Unknown slot."), 404
    data = _read_json(SAVES_404 / f"slot_{slot}.json", None)
    if data is None:
        return jsonify(error="Empty slot."), 404
    return jsonify(data)


@app.post("/api/404/save/<slot>")
def save_404(slot):
    data = request.get_json(silent=True)
    if slot not in SLOTS_404 or not isinstance(data, dict):
        return jsonify(error="Bad request."), 400
    with LOCK:
        _write_json(SAVES_404 / f"slot_{slot}.json", data)
    return jsonify(ok=True)


@app.post("/api/404/delete/<slot>")
def delete_404(slot):
    if slot not in SLOTS_404:
        return jsonify(error="Unknown slot."), 404
    path = SAVES_404 / f"slot_{slot}.json"
    with LOCK:
        if path.exists():
            path.unlink()
    return jsonify(ok=True)


@app.get("/")
@app.get("/<path:path>")
def frontend(path="index.html"):
    if not DIST.exists():
        return ("Frontend not built. Run `npm run dev` in /frontend and open "
                "http://localhost:5173, or `npm run build` to serve it from here."), 404
    target = DIST / path
    if target.is_file():
        return send_from_directory(DIST, path)
    return send_from_directory(DIST, "index.html")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)
