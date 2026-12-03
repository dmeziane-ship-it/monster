import pytest
from fastapi.testclient import TestClient

from app.api import create_app
from tests.test_center import FakeRng


@pytest.fixture
def client(tmp_path):
    return TestClient(create_app(tmp_path, FakeRng(roll=0.9)))


def body(**o):
    data = dict(name="gizmo", species="Gremlin", dimension="1A", age=3, health=50,
                energy=50, hunger=50, intelligence=40, strength=20, mood="Happy",
                abilities="Chew, Glow")
    data.update(o)
    return data


def test_state_has_five_monsters_and_inventory(client):
    s = client.get("/api/state").json()
    assert len(s["monsters"]) == 5 and s["inventory"]["food"] == 100 and s["day"] == 1


def test_website_is_served(client):
    r = client.get("/")
    assert r.status_code == 200 and "text/html" in r.headers["content-type"]


def test_register_then_find(client):
    r = client.post("/api/monsters", json=body())
    assert r.status_code == 201 and r.json()["result"]["id"] == "M006"
    assert client.get("/api/monsters/gizmo").json()["monster"]["species"] == "Gremlin"
    assert len(client.get("/api/monsters", params={"q": "grem"}).json()["monsters"]) == 1


def test_register_errors_are_clear_not_crashes(client):
    r = client.post("/api/monsters", json=body(age="abc"))
    assert r.status_code == 422 and r.json()["error"] == "invalid_input"
    assert "Age" in r.json()["message"]
    r = client.post("/api/monsters", json=body(health=500))
    assert r.status_code == 422 and "Health" in r.json()["message"]
    r = client.post("/api/monsters", json=body(name="bob"))
    assert r.status_code == 409 and r.json()["error"] == "duplicate_monster"
    r = client.post("/api/monsters", json={"name": "x"})
    assert r.status_code == 422 and "required" in r.json()["message"]


def test_unknown_monster_is_404(client):
    r = client.get("/api/monsters/nobody")
    assert r.status_code == 404 and r.json()["error"] == "monster_not_found"


def test_feed_train_heal_battle_and_new_day(client):
    r = client.post("/api/monsters/bob/feed", json={"amount": 50}).json()
    assert r["result"]["accepted"] and r["state"]["inventory"]["food"] == 50
    r = client.post("/api/monsters/bob/train").json()
    assert r["state"]["inventory"]["training_chips"] == 99
    r = client.post("/api/monsters/bob/heal").json()
    assert r["result"]["action"] == "none"
    r = client.post("/api/battle", json={"a": "bob", "b": "zara"}).json()
    assert r["result"]["winner"] in ("M001", "M002")
    r = client.post("/api/new-day").json()
    assert r["state"]["day"] == 2 and r["result"]["event"]


def test_feed_more_than_we_have_is_409(client):
    r = client.post("/api/monsters/bob/feed", json={"amount": 5000})
    assert r.status_code == 409 and r.json()["error"] == "insufficient_resources"


def test_skin_can_be_changed_and_is_validated(client):
    assert client.put("/api/monsters/bob/skin", json={"skin": "golden"}).status_code == 200
    assert client.get("/api/monsters/bob").json()["monster"]["skin"] == "golden"
    assert client.put("/api/monsters/bob/skin", json={"skin": "rainbow"}).status_code == 422


def test_save_load_reset_and_autosave(client, tmp_path):
    assert client.post("/api/load").status_code == 404           # nothing saved yet
    client.post("/api/monsters/bob/train")
    saved = client.post("/api/save").json()["result"]
    assert saved["exists"] and saved["monsters"] == 5
    client.post("/api/monsters/bob/train")
    assert client.get("/api/state").json()["inventory"]["training_chips"] == 98
    state = client.post("/api/load").json()["state"]
    assert state["inventory"]["training_chips"] == 99
    client.post("/api/reset")
    assert client.get("/api/state").json()["inventory"]["training_chips"] == 100
    # a fresh app on the same folder resumes from the autosave
    client.post("/api/monsters/bob/train")
    again = TestClient(create_app(tmp_path))
    assert again.get("/api/state").json()["inventory"]["training_chips"] == 99
