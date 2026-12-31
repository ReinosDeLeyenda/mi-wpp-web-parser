from routers.library import library_change
import json
import os
from pathlib import Path
import threading
from uuid import UUID, uuid4
from pydantic import BaseModel, Field
from fastapi import HTTPException
from parsers import decoded_cache
from parsers.archives import ARCHIVE_EXTS, SNIFF_EXTS
from parsers.sqlite_handler import SIDECAR_HINT, SQLITE_EXTS, require_closed_sqlite, sidecar_owner
from paths import within_root
from fastapi import APIRouter
from database import load_config

junk_router = APIRouter()

JUNK_PATTERNS = (
    "wowsql", "screenshot", "creaturecache", "gameobjectcache", "npccache",
    "questcache", "pagetextcache", "petitioncache", "arenateamcache",
    "itemcache", "guildcache", "wowcache", "dbcache", "titleiconsindex", "_log.", "_info."
)
IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp", ".tga")
MEDIA_EXTS = (".mp4", ".mkv", ".avi", ".mov", ".webm", ".flv", ".wmv")

def is_non_sniff_junk(filename: str) -> bool:
    low = os.path.basename(filename).lower()
    if low.endswith(SNIFF_EXTS + ARCHIVE_EXTS) or sidecar_owner(low):
        return False
    if low.endswith(IMAGE_EXTS + MEDIA_EXTS):
        return True
    return any(tag in low for tag in JUNK_PATTERNS)

CLEANUP_LOCK = threading.RLock()


def _vault(root):
    folder = Path(within_root(root, "", allow_root=True)) / ".wpp-quarantine"
    if folder.is_symlink() or folder.resolve() != folder:
        raise HTTPException(409, "Invalid quarantine folder.")
    return folder


def quarantine(root, relative):
    """Keep the manifest and payload on the original filesystem for recovery."""
    with CLEANUP_LOCK:
        source = Path(within_root(root, relative))
        if not source.is_file():
            raise HTTPException(409, "File changed. Refresh the list.")
        # Error cleanup and duplicate cleanup also call this function directly.
        if sidecar_owner(source.name):
            raise HTTPException(409, SIDECAR_HINT)
        if source.name.lower().endswith(SQLITE_EXTS):
            require_closed_sqlite(source)
        folder = _vault(root)
        folder.mkdir(mode=0o700, exist_ok=True)
        entry = folder / uuid4().hex
        with entry.with_suffix(".json").open("x", encoding="utf-8") as f:
            json.dump({"rel_path": relative, "id": entry.name}, f)
            f.flush()
            os.fsync(f.fileno())
        source.rename(entry.with_suffix(".data"))
        decoded_cache.forget(source)
        return entry.name


@junk_router.get("/api/quarantine")
def list_quarantine():
    root = load_config()["sniffs_dir"]
    items = []
    if root:
        for path in sorted(_vault(root).glob("*.json")):
            if path.is_symlink() or not path.with_suffix(".data").is_file():
                continue
            items.append(json.loads(path.read_text(encoding="utf-8")))
    return {"files": items}


class RestoreRequest(BaseModel):
    id: UUID


@junk_router.post("/api/restore-file")
@library_change()
def restore_file(req: RestoreRequest):
    with CLEANUP_LOCK:
        root = load_config()["sniffs_dir"]
        base = _vault(root) / req.id.hex
        meta, data = base.with_suffix(".json"), base.with_suffix(".data")
        if not all(p.is_file() and not p.is_symlink() for p in (meta, data)):
            raise HTTPException(404, "Quarantined file unavailable.")
        relative = json.loads(meta.read_text(encoding="utf-8"))["rel_path"]
        dest = Path(within_root(root, relative))
        dest.parent.mkdir(parents=True, exist_ok=True)
        try:
            if os.name == "nt":
                data.rename(dest)
            else:
                os.link(data, dest)
                data.unlink()
        except FileExistsError:
            raise HTTPException(409, "Another file now exists at the original location.")
        meta.unlink()
        return {"restored": relative}


def check_quarantined_copy(root, token, verification):
    _, before, keeper, retained = verification
    moved = _vault(root) / (token + ".data")
    other = Path(within_root(root, keeper))
    if moved.is_symlink() or not moved.is_file() or not other.is_file():
        raise HTTPException(409, "Source changed during cleanup.")
    if not os.path.samestat(moved.stat(), before) or not os.path.samestat(other.stat(), retained):
        raise HTTPException(409, "Source changed during cleanup.")
    with moved.open("rb") as source, other.open("rb") as survivor:
        while True:
            chunk = source.read(1024**2)
            if chunk != survivor.read(1024**2):
                raise HTTPException(409, "Contents changed during cleanup.")
            if not chunk:
                break


def _version(info):
    return f"{info.st_dev}:{info.st_ino}:{info.st_size}:{info.st_mtime_ns}:{info.st_ctime_ns}"


@junk_router.get("/api/junk-files")
def scan_junk_files():
    root = load_config()["sniffs_dir"]
    found, total = [], 0
    if root and os.path.isdir(root):
        for folder, dirs, names in os.walk(root):
            dirs[:] = sorted(d for d in dirs if d != ".wpp-quarantine")
            for name in sorted(names):
                path = Path(folder) / name
                if not is_non_sniff_junk(name) or path.is_symlink() or not path.is_file():
                    continue
                info = path.stat()
                total += info.st_size
                found.append({"rel_path": os.path.relpath(path, root), "version": _version(info),
                              "size_kb": round(info.st_size / 1024, 1)})
    return {"count": len(found), "total_mb": round(total / 1024**2, 2), "files": found}


class ReviewedFile(BaseModel):
    rel_path: str
    version: str


class CleanupRequest(BaseModel):
    files: list[ReviewedFile] = Field(min_length=1)


@junk_router.post("/api/delete-junk-files")
@library_change()
def delete_junk_files(req: CleanupRequest):
    removed, skipped = [], []
    with CLEANUP_LOCK:
        root = load_config()["sniffs_dir"]
        for item in req.files:
            try:
                path = Path(within_root(root, item.rel_path))
                if is_non_sniff_junk(path.name) and path.is_file() and item.version == _version(path.stat()):
                    removed.append(quarantine(root, item.rel_path))
                    continue
            except (OSError, HTTPException):
                pass
            skipped.append(item.rel_path)
    return {"quarantined": removed, "skipped": skipped}
