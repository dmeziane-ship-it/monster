"""The Monster class.

Stats are private and only reachable through validated properties, so a
monster can never end up with Health = -500 (the encapsulation exercise from
the project document).
"""
from __future__ import annotations

import re

from .errors import InvalidStat

SKINS = ("default", "neon", "shadow", "golden")

# (label, minimum, maximum)
LIMITS = {
    "age": ("Age", 0, 9999),
    "health": ("Health", 0, 100),
    "energy": ("Energy", 0, 100),
    "hunger": ("Hunger", 0, 100),
    "intelligence": ("Intelligence", 0, 999),
    "strength": ("Strength", 0, 999),
}

_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,12}$")
_NAME_RE = re.compile(r"^[A-Za-z0-9_ -]{1,24}$")


def validate_stat(field: str, value) -> int:
    label, low, high = LIMITS[field]
    if isinstance(value, bool):
        raise InvalidStat(f"{label} must be a whole number.")
    try:
        number = int(value)
        if isinstance(value, float) and value != number:
            raise ValueError
    except (TypeError, ValueError):
        raise InvalidStat(f"{label} must be a whole number.") from None
    if not low <= number <= high:
        raise InvalidStat(f"{label} must be between {low} and {high}.")
    return number


def _text(label: str, value, max_len: int) -> str:
    if not isinstance(value, str) or not value.strip():
        raise InvalidStat(f"{label} can't be empty.")
    value = value.strip()
    if len(value) > max_len:
        raise InvalidStat(f"{label} can have at most {max_len} characters.")
    return value


def parse_abilities(value) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        value = value.split(",")
    abilities: list[str] = []
    for item in value:
        item = str(item).strip()
        if item and item.lower() not in [a.lower() for a in abilities]:
            if len(item) > 40:
                raise InvalidStat("Each ability can have at most 40 characters.")
            abilities.append(item)
    if len(abilities) > 8:
        raise InvalidStat("A monster can have at most 8 abilities.")
    return abilities


def _stat(field: str) -> property:
    private = "_" + field

    def getter(self):
        return getattr(self, private)

    def setter(self, value):
        setattr(self, private, validate_stat(field, value))

    return property(getter, setter)


class Monster:
    age = _stat("age")
    health = _stat("health")
    energy = _stat("energy")
    hunger = _stat("hunger")
    intelligence = _stat("intelligence")
    strength = _stat("strength")

    def __init__(self, *, id, name, species, dimension, age, health, energy,
                 hunger, intelligence, strength, mood, abilities=None,
                 skin="default"):
        id = _text("ID", id, 12)
        if not _ID_RE.match(id):
            raise InvalidStat("ID can only use letters, numbers, - and _.")
        name = _text("Name", name, 24)
        if not _NAME_RE.match(name):
            raise InvalidStat("Name can only use letters, numbers, spaces, - and _.")
        self.id = id
        self.name = name.lower()
        self.species = _text("Species", species, 40)
        self.dimension = _text("Dimension", dimension, 12)
        self.mood = _text("Mood", mood, 24)
        self.age = age
        self.health = health
        self.energy = energy
        self.hunger = hunger
        self.intelligence = intelligence
        self.strength = strength
        self.abilities = parse_abilities(abilities)
        self.skin = skin if skin in SKINS else "default"

    # -- behaviour ---------------------------------------------------------
    def adjust(self, field: str, delta: int) -> int:
        """Add delta to a stat, keeping it inside its allowed range."""
        _, low, high = LIMITS[field]
        setattr(self, field, max(low, min(high, getattr(self, field) + delta)))
        return getattr(self, field)

    def add_ability(self, ability: str) -> bool:
        if ability.lower() in [a.lower() for a in self.abilities]:
            return False
        self.abilities.append(ability)
        return True

    # -- (de)serialisation -------------------------------------------------
    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "species": self.species,
            "dimension": self.dimension,
            "age": self.age,
            "health": self.health,
            "energy": self.energy,
            "hunger": self.hunger,
            "intelligence": self.intelligence,
            "strength": self.strength,
            "mood": self.mood,
            "abilities": list(self.abilities),
            "skin": self.skin,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Monster":
        return cls(**{k: data.get(k) for k in (
            "id", "name", "species", "dimension", "age", "health", "energy",
            "hunger", "intelligence", "strength", "mood", "abilities", "skin")})

    def clone(self, **changes) -> "Monster":
        data = self.to_dict()
        data.update(changes)
        return Monster.from_dict(data)
