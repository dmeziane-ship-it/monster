"""Custom exceptions for the Monster Rehabilitation Center.

Every error carries an HTTP status and a short machine-readable code so the
API can answer with a clear message instead of crashing.
"""


class CenterError(Exception):
    status = 400
    code = "center_error"

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class MonsterNotFound(CenterError):
    status = 404
    code = "monster_not_found"


class DuplicateMonster(CenterError):
    status = 409
    code = "duplicate_monster"


class InvalidStat(CenterError):
    status = 422
    code = "invalid_stat"


class InsufficientResources(CenterError):
    status = 409
    code = "insufficient_resources"


class NoMonsters(CenterError):
    status = 409
    code = "no_monsters"


class SameMonster(CenterError):
    status = 400
    code = "same_monster"


class SaveNotFound(CenterError):
    status = 404
    code = "save_not_found"
