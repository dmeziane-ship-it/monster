"""JSON save files (atomic writes so a crash can't corrupt a save)."""
from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path


class Storage:
    def __init__(self, directory):
        self.directory = Path(directory)
        self.directory.mkdir(parents=True, exist_ok=True)

    def _path(self, name: str) -> Path:
        return self.directory / f"{name}.json"

    def write(self, name: str, state: dict) -> None:
        payload = {
            "version": 1,
            "saved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "state": state,
        }
        fd, tmp = tempfile.mkstemp(dir=self.directory, suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(payload, handle, indent=2, ensure_ascii=False)
            os.replace(tmp, self._path(name))
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)

    def read(self, name: str) -> dict | None:
        """Return the saved payload, or None if missing or unreadable."""
        path = self._path(name)
        if not path.exists():
            return None
        try:
            with open(path, encoding="utf-8") as handle:
                payload = json.load(handle)
            if not isinstance(payload.get("state"), dict):
                return None
            return payload
        except (OSError, json.JSONDecodeError):
            return None

    def info(self, name: str) -> dict:
        payload = self.read(name)
        if payload is None:
            return {"exists": False}
        state = payload["state"]
        return {
            "exists": True,
            "saved_at": payload.get("saved_at"),
            "day": state.get("day"),
            "monsters": len(state.get("monsters", [])),
            "food": state.get("inventory", {}).get("food"),
        }
