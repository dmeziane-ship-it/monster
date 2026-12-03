"""Game rules for the Monster Rehabilitation Center.

All rules come from the original Monsters.py:
  * feeding can be refused when hunger is above 80 (a coin flip)
  * training costs 1 chip and gives +5 strength / +5 intelligence
  * healing uses medicine (health < 20) or energy cells (energy < 20)
  * the battle winner comes from the average of health, strength, intelligence
  * six strange events can hit a random monster
"""
from __future__ import annotations

import random
import re
import statistics

from .errors import (DuplicateMonster, InsufficientResources, InvalidStat,
                     MonsterNotFound, NoMonsters, SameMonster)
from .models import SKINS, Monster

STARTING_INVENTORY = {
    "food": 100,
    "medicine": 100,
    "energy_cells": 100,
    "training_chips": 100,
    "mutation_serum": 100,
}

ITEM_LABELS = {
    "food": "food",
    "medicine": "medicine",
    "energy_cells": "energy cells",
    "training_chips": "training chips",
    "mutation_serum": "mutation serum",
}

STARTING_MONSTERS = [
    dict(id="M001", name="bob", species="Quantum Hamster", dimension="7B", age=42,
         health=87, energy=65, hunger=20, intelligence=94, strength=12,
         mood="Curious", abilities=["Teleportation", "Time Travel"]),
    dict(id="M002", name="zara", species="Alien", dimension="15B", age=120,
         health=67, energy=50, hunger=71, intelligence=110, strength=10,
         mood="Nervous", abilities=["Melting"]),
    dict(id="M003", name="chrono_frog", species="Temporal Amphibian", dimension="12T",
         age=87, health=82, energy=71, hunger=35, intelligence=88, strength=24,
         mood="Confused", abilities=["Time Rewind", "Temporal Jump"]),
    dict(id="M004", name="mimic_slime", species="Adaptive Slime", dimension="4S", age=6,
         health=95, energy=80, hunger=91, intelligence=76, strength=31,
         mood="Curious", abilities=["Shape Shift", "Ability Copy"]),
    dict(id="M005", name="void_rooster", species="Cosmic Bird", dimension="9A", age=13,
         health=74, energy=91, hunger=28, intelligence=67, strength=47,
         mood="Aggressive", abilities=["Void Scream", "Ability Suppression"]),
]

EVENTS = ("escape", "duplication", "energy_loss", "evolution", "invisibility", "time_loop")

HUNGER_REFUSAL_LIMIT = 80   # above this, the monster may refuse food
CLOSE_MATCH_GAP = 15        # battles closer than this are decided by a coin flip


class Center:
    def __init__(self, rng: random.Random | None = None):
        self.rng = rng or random.Random()
        self.reset()

    # ------------------------------------------------------------------ state
    def reset(self) -> None:
        self.day = 1
        self.inventory = dict(STARTING_INVENTORY)
        self.monsters: dict[str, Monster] = {}
        for data in STARTING_MONSTERS:
            monster = Monster(**data)
            self.monsters[monster.id.lower()] = monster

    def snapshot(self) -> dict:
        return {
            "day": self.day,
            "inventory": dict(self.inventory),
            "monsters": [m.to_dict() for m in self.monsters.values()],
        }

    def restore(self, state: dict) -> None:
        """Replace the whole center with a saved state (all-or-nothing)."""
        inventory = dict(STARTING_INVENTORY)
        for item in inventory:
            value = state.get("inventory", {}).get(item, 0)
            if not isinstance(value, int) or value < 0:
                raise InvalidStat("The save file has an invalid inventory.")
            inventory[item] = value
        day = state.get("day", 1)
        if not isinstance(day, int) or day < 1:
            raise InvalidStat("The save file has an invalid day.")
        monsters: dict[str, Monster] = {}
        for data in state.get("monsters", []):
            monster = Monster.from_dict(data)
            monsters[monster.id.lower()] = monster
        self.day, self.inventory, self.monsters = day, inventory, monsters

    # ---------------------------------------------------------------- lookups
    def find(self, ref: str) -> Monster | None:
        ref = str(ref).strip().lower()
        if ref in self.monsters:
            return self.monsters[ref]
        for monster in self.monsters.values():
            if monster.name == ref:
                return monster
        return None

    def get(self, ref: str) -> Monster:
        monster = self.find(ref)
        if monster is None:
            raise MonsterNotFound(f"No monster called '{ref}' in the center.")
        return monster

    def next_id(self) -> str:
        numbers = [int(m.group(1)) for mid in self.monsters
                   if (m := re.fullmatch(r"m(\d+)", mid))]
        number = max(numbers, default=0) + 1
        while f"m{number:03d}" in self.monsters:
            number += 1
        return f"M{number:03d}"

    def search(self, query: str = "", min_intelligence: int | None = None) -> list[Monster]:
        query = (query or "").strip().lower()
        results = []
        for monster in self.monsters.values():
            haystack = " ".join([monster.id, monster.name, monster.species,
                                 monster.dimension, monster.mood,
                                 *monster.abilities]).lower().replace("_", " ")
            if query and query.replace("_", " ") not in haystack:
                continue
            if min_intelligence is not None and monster.intelligence < min_intelligence:
                continue
            results.append(monster)
        return results

    # -------------------------------------------------------------- inventory
    def _spend(self, item: str, quantity: int) -> None:
        have = self.inventory[item]
        if have < quantity:
            raise InsufficientResources(
                f"Not enough {ITEM_LABELS[item]}: need {quantity}, have {have}.")
        self.inventory[item] = have - quantity

    # ------------------------------------------------------------ registering
    def register(self, data: dict) -> Monster:
        given_id = str(data.get("id") or "").strip()
        monster = Monster(
            id=given_id or self.next_id(),
            name=data.get("name"), species=data.get("species"),
            dimension=data.get("dimension"), age=data.get("age"),
            health=data.get("health"), energy=data.get("energy"),
            hunger=data.get("hunger"), intelligence=data.get("intelligence"),
            strength=data.get("strength"), mood=data.get("mood"),
            abilities=data.get("abilities"), skin=data.get("skin", "default"),
        )
        if self.find(monster.name) is not None:
            raise DuplicateMonster("This monster's name already exists.")
        if monster.id.lower() in self.monsters:
            raise DuplicateMonster("This monster ID already exists.")
        self.monsters[monster.id.lower()] = monster
        return monster

    def set_skin(self, ref: str, skin: str) -> Monster:
        if skin not in SKINS:
            raise InvalidStat(f"Skin must be one of: {', '.join(SKINS)}.")
        monster = self.get(ref)
        monster.skin = skin
        return monster

    # ---------------------------------------------------------------- feeding
    def feed(self, ref: str, amount) -> dict:
        monster = self.get(ref)
        if isinstance(amount, bool) or not isinstance(amount, int) or amount <= 0:
            raise InvalidStat("Food amount must be a whole number above 0.")
        if amount > self.inventory["food"]:
            raise InsufficientResources(
                f"Sorry, we have {self.inventory['food']} units of food.")
        refuses = (monster.hunger > HUNGER_REFUSAL_LIMIT and self.rng.random() < 0.5)
        if refuses:
            return {"accepted": False, "food_used": 0, "monster": monster.to_dict(),
                    "message": "The monster didn't accept the food."}
        before = {"energy": monster.energy, "hunger": monster.hunger}
        self._spend("food", amount)
        monster.adjust("energy", 5)
        monster.adjust("hunger", -(amount // 5))
        return {"accepted": True, "food_used": amount, "monster": monster.to_dict(),
                "before": before, "message": "Monster fed successfully!"}

    # --------------------------------------------------------------- training
    def train(self, ref: str) -> dict:
        monster = self.get(ref)
        self._spend("training_chips", 1)
        before = {"strength": monster.strength, "intelligence": monster.intelligence}
        monster.adjust("strength", 5)
        monster.adjust("intelligence", 5)
        return {"monster": monster.to_dict(), "before": before,
                "message": "Monster trained successfully!"}

    # ---------------------------------------------------------------- healing
    def heal(self, ref: str) -> dict:
        monster = self.get(ref)
        if monster.health < 20:
            self._spend("medicine", 5)
            before = monster.health
            monster.adjust("health", 10)
            return {"action": "health", "before": before, "monster": monster.to_dict(),
                    "message": f"Health is now {monster.health} (+10)."}
        if monster.energy < 20:
            self._spend("energy_cells", 2)
            before = monster.energy
            monster.adjust("energy", 4)
            return {"action": "energy", "before": before, "monster": monster.to_dict(),
                    "message": f"Energy is now {monster.energy} (+4)."}
        if monster.hunger > 20:
            return {"action": "needs_feeding", "monster": monster.to_dict(),
                    "message": "The monster has to be fed."}
        return {"action": "none", "monster": monster.to_dict(),
                "message": "Your monster doesn't need treatment."}

    # --------------------------------------------------------------- battling
    def battle(self, ref_a: str, ref_b: str) -> dict:
        a, b = self.get(ref_a), self.get(ref_b)
        if a is b:
            raise SameMonster("Choose two different monsters.")
        perf_a = [a.health, a.strength, a.intelligence]
        perf_b = [b.health, b.strength, b.intelligence]
        gap = sum(abs(x - y) for x, y in zip(perf_a, perf_b)) / 3
        power_a, power_b = statistics.mean(perf_a), statistics.mean(perf_b)
        if gap <= CLOSE_MATCH_GAP:
            winner, method = self.rng.choice([a, b]), "coin_flip"
        elif power_a != power_b:
            winner, method = (a if power_a > power_b else b), "power"
        else:
            winner, method = self.rng.choice([a, b]), "coin_flip"
        return {
            "a": a.to_dict(), "b": b.to_dict(),
            "power_a": round(power_a, 1), "power_b": round(power_b, 1),
            "gap": round(gap, 1), "method": method,
            "winner": winner.id,
        }

    # ------------------------------------------------------------ new day
    def new_day(self) -> dict:
        """Advance one day and let a strange event hit a random monster."""
        if not self.monsters:
            raise NoMonsters("There are no monsters in the center!")
        self.day += 1
        monster = self.rng.choice(list(self.monsters.values()))
        event = self.rng.choice(EVENTS)
        result = {"day": self.day, "event": event, "monster": monster.to_dict(),
                  "new_monster": None, "changes": {}}
        name = monster.name

        if event == "escape":
            del self.monsters[monster.id.lower()]
            result["message"] = f"{name} escaped!"
        elif event == "energy_loss":
            before = monster.energy
            monster.energy = round(before * 0.7)
            result["changes"] = {"energy": [before, monster.energy]}
            result["message"] = f"{name} lost 30% energy."
        elif event == "evolution":
            e, s = monster.energy, monster.strength
            monster.adjust("energy", 8)
            monster.adjust("strength", 7)
            result["changes"] = {"energy": [e, monster.energy],
                                 "strength": [s, monster.strength]}
            result["message"] = f"{name} evolved!"
        elif event == "invisibility":
            monster.add_ability("Invisibility")
            result["message"] = f"{name} learned Invisibility!"
        elif event == "time_loop":
            e, i = monster.energy, monster.intelligence
            monster.adjust("energy", -5)
            monster.adjust("intelligence", 8)
            result["changes"] = {"energy": [e, monster.energy],
                                 "intelligence": [i, monster.intelligence]}
            result["message"] = f"{name} experienced a time loop!"
        elif event == "duplication":
            copy = self._duplicate(monster)
            result["new_monster"] = copy.to_dict()
            result["message"] = f"{name} has been duplicated!"

        result["monster_after"] = (monster.to_dict() if event != "escape" else None)
        return result

    def _duplicate(self, monster: Monster) -> Monster:
        new_id, new_name = "D" + monster.id, monster.name + "_copy"
        n = 2
        while new_id.lower() in self.monsters or self.find(new_name):
            new_id = f"D{n}{monster.id}"[:12]
            new_name = f"{monster.name}_copy{n}"[:24]
            n += 1
        copy = monster.clone(id=new_id, name=new_name)
        self.monsters[copy.id.lower()] = copy
        return copy
