import pytest

from app.center import Center
from app.errors import (DuplicateMonster, InsufficientResources, InvalidStat,
                        MonsterNotFound, NoMonsters, SameMonster)
from app.models import Monster


class FakeRng:
    """Deterministic stand-in for random.Random."""

    def __init__(self, roll=0.0, picks=None):
        self.roll, self.picks = roll, list(picks or [])

    def random(self):
        return self.roll

    def choice(self, seq):
        if self.picks:
            want = self.picks.pop(0)
            for item in seq:
                if item == want or getattr(item, "id", None) == want:
                    return item
        return seq[0]


def new_monster(**overrides):
    data = dict(name="gizmo", species="Gremlin", dimension="1A", age=3,
                health=50, energy=50, hunger=50, intelligence=40, strength=20,
                mood="Happy", abilities="Chew, Glow")
    data.update(overrides)
    return data


# ------------------------------------------------------------------ monsters
def test_starts_with_the_five_original_monsters_and_100_of_everything():
    c = Center()
    assert [m.id for m in c.monsters.values()] == ["M001", "M002", "M003", "M004", "M005"]
    assert all(v == 100 for v in c.inventory.values())


def test_stats_reject_impossible_values():
    m = Center().get("bob")
    with pytest.raises(InvalidStat):
        m.health = -500
    with pytest.raises(InvalidStat):
        m.energy = 101
    with pytest.raises(InvalidStat):
        m.strength = "abc"
    assert m.health == 87


def test_adjust_clamps_instead_of_failing():
    m = Center().get("bob")
    m.adjust("health", 500)
    assert m.health == 100
    m.adjust("energy", -500)
    assert m.energy == 0


def test_register_generates_next_id_and_lowercases_name():
    c = Center()
    m = c.register(new_monster(name="Gizmo"))
    assert m.id == "M006" and m.name == "gizmo"
    assert m.abilities == ["Chew", "Glow"]


def test_register_rejects_duplicate_name_and_id():
    c = Center()
    with pytest.raises(DuplicateMonster):
        c.register(new_monster(name="BOB"))
    with pytest.raises(DuplicateMonster):
        c.register(new_monster(id="m001"))


def test_register_validates_every_field():
    c = Center()
    with pytest.raises(InvalidStat):
        c.register(new_monster(age="abc"))
    with pytest.raises(InvalidStat):
        c.register(new_monster(health=150))
    with pytest.raises(InvalidStat):
        c.register(new_monster(name="  "))
    assert len(c.monsters) == 5


def test_lookup_works_by_id_or_name_in_any_case():
    c = Center()
    assert c.get("M003") is c.get("chrono_frog") is c.get("CHRONO_FROG")
    with pytest.raises(MonsterNotFound):
        c.get("nobody")


# ------------------------------------------------------------------- feeding
def test_feeding_reduces_hunger_by_a_fifth_and_adds_5_energy():
    c = Center()
    out = c.feed("bob", 50)          # hunger 20, energy 65
    bob = c.get("bob")
    assert out["accepted"] and bob.hunger == 10 and bob.energy == 70
    assert c.inventory["food"] == 50


def test_energy_never_goes_over_100():
    c = Center()
    c.feed("void_rooster", 5)        # energy 91 -> 96
    c.feed("void_rooster", 5)        # -> 100 (capped)
    assert c.get("void_rooster").energy == 100


def test_very_hungry_monster_can_refuse_and_keeps_the_food():
    c = Center(FakeRng(roll=0.1))    # below 0.5 = refuses
    out = c.feed("mimic_slime", 20)  # hunger 91
    assert not out["accepted"]
    assert c.inventory["food"] == 100 and c.get("mimic_slime").hunger == 91


def test_very_hungry_monster_can_accept():
    c = Center(FakeRng(roll=0.9))
    assert c.feed("mimic_slime", 20)["accepted"]
    assert c.get("mimic_slime").hunger == 87


def test_hunger_80_or_less_never_refuses():
    c = Center(FakeRng(roll=0.0))
    assert c.feed("zara", 10)["accepted"]   # hunger 71


def test_feed_rejects_bad_amounts():
    c = Center()
    for bad in (0, -3):
        with pytest.raises(InvalidStat):
            c.feed("bob", bad)
    with pytest.raises(InsufficientResources):
        c.feed("bob", 101)


# ------------------------------------------------------------------ training
def test_training_costs_one_chip_and_adds_5_5():
    c = Center()
    c.train("bob")
    bob = c.get("bob")
    assert (bob.strength, bob.intelligence) == (17, 99)
    assert c.inventory["training_chips"] == 99


def test_training_without_chips_fails():
    c = Center()
    c.inventory["training_chips"] = 0
    with pytest.raises(InsufficientResources):
        c.train("bob")


# ------------------------------------------------------------------- healing
def test_heal_health_uses_5_medicine_for_10_health():
    c = Center()
    c.get("bob").health = 10
    out = c.heal("bob")
    assert out["action"] == "health" and c.get("bob").health == 20
    assert c.inventory["medicine"] == 95


def test_heal_energy_uses_2_cells_for_4_energy():
    c = Center()
    c.get("bob").energy = 10
    out = c.heal("bob")
    assert out["action"] == "energy" and c.get("bob").energy == 14
    assert c.inventory["energy_cells"] == 98


def test_heal_tells_hungry_monsters_to_eat_and_healthy_ones_to_rest():
    c = Center()
    assert c.heal("zara")["action"] == "needs_feeding"   # hunger 71
    c.get("zara").hunger = 0
    assert c.heal("zara")["action"] == "none"
    assert c.inventory["medicine"] == 100


def test_heal_without_medicine_fails():
    c = Center()
    c.get("bob").health = 5
    c.inventory["medicine"] = 4
    with pytest.raises(InsufficientResources):
        c.heal("bob")


# ------------------------------------------------------------------- battles
def test_battle_winner_is_the_stronger_average_when_gap_is_big():
    c = Center()
    out = c.battle("bob", "void_rooster")     # gap 25 > 15, averages 64.3 vs 62.7
    assert out["method"] == "power" and out["winner"] == "M001"
    assert (out["power_a"], out["power_b"], out["gap"]) == (64.3, 62.7, 25.0)
    c.get("bob").health, c.get("bob").strength, c.get("bob").intelligence = 10, 10, 10
    out = c.battle("bob", "zara")
    assert out["method"] == "power" and out["winner"] == "M002"


def test_close_battle_uses_the_coin_flip():
    c = Center(FakeRng(picks=["M003"]))
    out = c.battle("bob", "chrono_frog")      # gap 7.7 <= 15
    assert out["method"] == "coin_flip" and out["winner"] == "M003"
    c.rng = FakeRng(picks=["M001"])
    assert c.battle("bob", "chrono_frog")["winner"] == "M001"


def test_cannot_battle_yourself():
    with pytest.raises(SameMonster):
        Center().battle("bob", "BOB")


# -------------------------------------------------------------------- events
def run_event(event, monster_id="M001"):
    c = Center(FakeRng(picks=[monster_id, event]))
    return c, c.new_day()


def test_new_day_advances_the_day():
    c, out = run_event("evolution")
    assert c.day == 2 and out["day"] == 2


def test_event_escape_removes_the_monster():
    c, out = run_event("escape")
    assert "m001" not in c.monsters and out["monster_after"] is None


def test_event_energy_loss_takes_30_percent():
    c, _ = run_event("energy_loss")
    assert c.get("bob").energy == 46      # 65 * 0.7 = 45.5 -> 46


def test_event_evolution():
    c, _ = run_event("evolution")
    assert (c.get("bob").energy, c.get("bob").strength) == (73, 19)


def test_event_invisibility_adds_the_ability_once():
    c, _ = run_event("invisibility")
    assert c.get("bob").abilities.count("Invisibility") == 1
    c.rng = FakeRng(picks=["M001", "invisibility"])
    c.new_day()
    assert c.get("bob").abilities.count("Invisibility") == 1


def test_event_time_loop():
    c, _ = run_event("time_loop")
    assert (c.get("bob").energy, c.get("bob").intelligence) == (60, 102)


def test_event_duplication_makes_a_copy_with_a_free_id_and_name():
    c, out = run_event("duplication")
    copy = c.get("bob_copy")
    assert copy.id == "DM001" and out["new_monster"]["id"] == "DM001"
    c.rng = FakeRng(picks=["M001", "duplication"])
    c.new_day()
    assert len(c.monsters) == 7 and len({m.id for m in c.monsters.values()}) == 7


def test_new_day_with_no_monsters_fails():
    c = Center()
    c.monsters.clear()
    with pytest.raises(NoMonsters):
        c.new_day()


# ------------------------------------------------------------------- search
def test_search_by_text_and_intelligence():
    c = Center()
    assert [m.name for m in c.search("slime")] == ["mimic_slime"]
    assert [m.name for m in c.search("", 100)] == ["zara"]
    assert [m.name for m in c.search("time")] == ["bob", "chrono_frog"]
    assert c.search("zzz") == []


# --------------------------------------------------------------- save/restore
def test_snapshot_and_restore_round_trip():
    c = Center()
    c.train("bob")
    c.new_day()
    saved = c.snapshot()
    other = Center()
    other.restore(saved)
    assert other.snapshot() == saved


def test_restore_rejects_a_broken_save_without_changing_anything():
    c = Center()
    before = c.snapshot()
    bad = c.snapshot()
    bad["monsters"][0]["health"] = 9999
    with pytest.raises(InvalidStat):
        c.restore(bad)
    assert c.snapshot() == before
