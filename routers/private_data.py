"""Local runtime settings are replaced atomically, including on Windows."""
import json
import os
import tempfile
from pathlib import Path
from threading import Lock

WRITE_LOCK = Lock()


def read_json(path, default):
    try:
        with open(path, encoding="utf-8-sig") as f:
            data = json.load(f)
    except FileNotFoundError:
        return default
    if not isinstance(data, type(default)):
        raise ValueError(f"Invalid data in {path}")
    return data


def save_json(path, data):
    folder = Path(path).parent
    folder.mkdir(exist_ok=True)
    tmp = tempfile.NamedTemporaryFile(dir=folder, mode="w", encoding="utf-8", delete=False)
    try:
        with tmp:
            json.dump(data, tmp, ensure_ascii=False, indent=2)
            tmp.flush()
            os.fsync(tmp.fileno())
        os.replace(tmp.name, path)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
