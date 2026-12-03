"""FastAPI application: JSON API under /api, the website at /."""
from __future__ import annotations

import os
import random
import threading
from pathlib import Path

from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .center import Center
from .errors import CenterError, SaveNotFound
from .models import SKINS
from .storage import Storage

ROOT = Path(__file__).resolve().parent.parent
STATIC_DIR = ROOT / "static"


class RegisterIn(BaseModel):
    id: str | None = None
    name: str
    species: str
    dimension: str
    age: int
    health: int = 100
    energy: int = 100
    hunger: int = 0
    intelligence: int = 50
    strength: int = 10
    mood: str = "Curious"
    abilities: str | list[str] = ""
    skin: str = "default"


class FeedIn(BaseModel):
    amount: int


class SkinIn(BaseModel):
    skin: str


class BattleIn(BaseModel):
    a: str
    b: str


def create_app(data_dir: str | os.PathLike | None = None,
               rng: random.Random | None = None) -> FastAPI:
    app = FastAPI(title="Interdimensional Monster Center", docs_url="/api/docs",
                  openapi_url="/api/openapi.json")
    storage = Storage(data_dir or os.environ.get("MONSTER_CENTER_DIR") or ROOT / "saves")
    center = Center(rng)
    lock = threading.RLock()

    # Resume the last autosave if there is one.
    autosave = storage.read("autosave")
    if autosave:
        try:
            center.restore(autosave["state"])
        except CenterError:
            center.reset()

    app.state.center = center
    app.state.storage = storage

    # ---------------------------------------------------------------- errors
    @app.exception_handler(CenterError)
    async def center_error(_: Request, exc: CenterError):
        return JSONResponse({"error": exc.code, "message": exc.message},
                            status_code=exc.status)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_: Request, exc: RequestValidationError):
        first = exc.errors()[0]
        field = str(first["loc"][-1]) if first.get("loc") else "input"
        problem = first.get("msg", "is not valid")
        if first.get("type") == "missing":
            message = f"{field.capitalize()} is required."
        elif "int" in first.get("type", ""):
            message = f"{field.capitalize()} must be a whole number."
        else:
            message = f"{field.capitalize()}: {problem}."
        return JSONResponse({"error": "invalid_input", "message": message},
                            status_code=422)

    # --------------------------------------------------------------- helpers
    def mutate(action):
        """Run a change under the lock, autosave, and return result + state."""
        with lock:
            result = action()
            storage.write("autosave", center.snapshot())
            return {"result": result, "state": center.snapshot()}

    # ---------------------------------------------------------------- routes
    @app.get("/api/state")
    def state():
        with lock:
            return {**center.snapshot(), "skins": list(SKINS)}

    @app.get("/api/next-id")
    def next_id():
        with lock:
            return {"id": center.next_id()}

    @app.get("/api/monsters")
    def search(q: str = "", min_intelligence: int | None = Query(None, ge=0)):
        with lock:
            return {"monsters": [m.to_dict() for m in center.search(q, min_intelligence)]}

    @app.get("/api/monsters/{ref}")
    def examine(ref: str):
        with lock:
            return {"monster": center.get(ref).to_dict()}

    @app.post("/api/monsters", status_code=201)
    def register(body: RegisterIn):
        return mutate(lambda: center.register(body.model_dump()).to_dict())

    @app.post("/api/monsters/{ref}/feed")
    def feed(ref: str, body: FeedIn):
        return mutate(lambda: center.feed(ref, body.amount))

    @app.post("/api/monsters/{ref}/train")
    def train(ref: str):
        return mutate(lambda: center.train(ref))

    @app.post("/api/monsters/{ref}/heal")
    def heal(ref: str):
        return mutate(lambda: center.heal(ref))

    @app.put("/api/monsters/{ref}/skin")
    def skin(ref: str, body: SkinIn):
        return mutate(lambda: center.set_skin(ref, body.skin).to_dict())

    @app.post("/api/battle")
    def battle(body: BattleIn):
        return mutate(lambda: center.battle(body.a, body.b))

    @app.post("/api/new-day")
    def new_day():
        return mutate(center.new_day)

    @app.get("/api/saves")
    def saves():
        return {"save": storage.info("save"), "autosave": storage.info("autosave")}

    @app.post("/api/save")
    def save():
        with lock:
            storage.write("save", center.snapshot())
            storage.write("autosave", center.snapshot())
            return {"result": storage.info("save"), "state": center.snapshot()}

    @app.post("/api/load")
    def load():
        with lock:
            payload = storage.read("save")
            if payload is None:
                raise SaveNotFound("No saved center found. Save the center first.")
            center.restore(payload["state"])
            storage.write("autosave", center.snapshot())
            return {"result": storage.info("save"), "state": center.snapshot()}

    @app.post("/api/reset")
    def reset():
        return mutate(lambda: (center.reset(), {"reset": True})[1])

    # The website itself. Mounted last so /api/* wins.
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="site")
    return app


app = create_app()
