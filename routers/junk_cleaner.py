import os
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
    if low.endswith(IMAGE_EXTS + MEDIA_EXTS):
        return True
    return any(tag in low for tag in JUNK_PATTERNS)

@junk_router.get("/api/junk-files")
def scan_junk_files():
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    found, total_bytes = [], 0
    if sdir and os.path.isdir(sdir):
        for root_d, _, fnames in os.walk(sdir):
            for fn in sorted(fnames):
                if is_non_sniff_junk(fn):
                    full = os.path.join(root_d, fn)
                    sz = os.path.getsize(full) if os.path.isfile(full) else 0
                    total_bytes += sz
                    found.append({"rel_path": os.path.relpath(full, sdir), "size_kb": round(sz / 1024, 1)})
    return {"count": len(found), "total_mb": round(total_bytes / (1024 * 1024), 2), "files": found[:300]}

@junk_router.post("/api/delete-junk-files")
def delete_junk_files():
    cfg = load_config()
    sdir = cfg.get("sniffs_dir", "")
    deleted, freed_bytes = 0, 0
    if sdir and os.path.isdir(sdir):
        for root_d, _, fnames in os.walk(sdir):
            for fn in fnames:
                if is_non_sniff_junk(fn):
                    full = os.path.join(root_d, fn)
                    try:
                        sz = os.path.getsize(full)
                        os.remove(full)
                        deleted += 1
                        freed_bytes += sz
                    except Exception:
                        pass
    return {"deleted": deleted, "freed_mb": round(freed_bytes / (1024 * 1024), 2)}