"""Keep capture operations inside the configured library on Windows and POSIX."""
import os
from pathlib import Path

from fastapi import HTTPException


STATE_DIR = Path(os.environ.get("WPP_STATE_DIR") or ".")


def within_root(root: str, relative: str, *, allow_root: bool = False) -> str:
    if not root:
        raise HTTPException(400, "Configure the capture directory first.")
    parts = relative.replace("\\", "/").split("/")
    if not relative and allow_root:
        return os.path.realpath(root)
    path = Path(root).resolve()
    for part in parts:
        if (not part or part.casefold() in (".", "..", ".wpp-quarantine") or part.endswith((" ", ".")) or any(c in part for c in '<>:"|?*')
                or any(ord(c) < 32 for c in part)
                or part.split(".")[0].upper() in _RESERVED):
            raise HTTPException(400, "Invalid relative file name.")
        path /= part
        if path.is_symlink() or path.resolve() != path:
            raise HTTPException(400, "Linked capture paths are not supported.")
    return str(path)


_RESERVED = {"NUL", "CON", "PRN", "AUX", *(f"{p}{i}" for p in ("COM", "LPT") for i in "123456789¹²³")}
