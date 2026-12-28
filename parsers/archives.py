import stat
from pathlib import Path
from fastapi import HTTPException
from parsers.sqlite_handler import SIDECAR_HINT, SQLITE_EXTS, sidecar_owner
from paths import within_root
import zipfile
import gzip
import shutil
import os

RAW_SNIFF_EXTS = (".pkt", ".awps", ".bin")
SNIFF_EXTS = RAW_SNIFF_EXTS + SQLITE_EXTS + (".txt",)
ARCHIVE_EXTS = (".zip", ".7z", ".rar", ".gz")

def inspect_archive_contents(file_path: str) -> str:
    low = file_path.lower()
    counts = {}
    try:
        names = []
        if low.endswith(".zip"):
            with zipfile.ZipFile(file_path, "r") as zf:
                names = [n for n in zf.namelist() if not n.endswith("/")]
        elif low.endswith(".7z"):
            import py7zr
            with py7zr.SevenZipFile(file_path, mode="r") as z:
                names = z.getnames()
        elif low.endswith(".rar"):
            import rarfile
            with rarfile.RarFile(file_path) as rf:
                names = [m.filename for m in rf.infolist() if not m.isdir()]
        elif low.endswith(".gz"):
            inner = os.path.splitext(os.path.basename(file_path))[0]
            return f"1 {os.path.splitext(inner)[1].lower() or '.pkt'}"
        for n in names:
            ext = os.path.splitext(n)[1].lower()
            if ext in SNIFF_EXTS + ARCHIVE_EXTS + (".txt",):
                counts[ext] = counts.get(ext, 0) + 1
    except Exception:
        return "Comprimido"
    return ", ".join(f"{v} {k}" for k, v in sorted(counts.items())) if counts else "0 sniffs"

def find_7z_exe() -> str:
    for p in (r"C:\Program Files\7-Zip\7z.exe", r"C:\Program Files (x86)\7-Zip\7z.exe"):
        if os.path.isfile(p):
            return p
    return shutil.which("7z") or ""

SEVEN_ZIP_EXE = find_7z_exe()

MAX_EXPANDED = int(os.getenv("WPP_MAX_EXPANDED_MIB", "4096")) * 1024**2
MAX_MEMBERS = int(os.getenv("WPP_MAX_MEMBERS", "2048"))


def extract_all_nested(archive_path: str, work_dir: str) -> list[str]:
    """Use one expansion budget across every layer of a single archive."""
    remaining = MAX_EXPANDED
    members = MAX_MEMBERS
    result = []

    def extract(source, directory, depth):
        if depth > 10:
            raise HTTPException(413, "Too many nested archives.")
        directory.mkdir()
        outputs = {}

        def reserve(name, size, is_dir=False):
            nonlocal remaining, members
            members -= 1
            if members < 0 or size > remaining:
                raise HTTPException(413, "Archive exceeds the extraction budget.")
            target = Path(within_root(str(directory), name.rstrip("/\\") if is_dir else name))
            if is_dir:
                return
            if sidecar_owner(target.name):
                raise HTTPException(409, SIDECAR_HINT)
            if target in outputs or " -> " in name:
                raise HTTPException(422, "Ambiguous archive member name.")
            outputs[target] = size
            remaining -= size
            return target

        def copy(reader, target):
            nonlocal remaining
            available = remaining + outputs[target]
            target.parent.mkdir(parents=True, exist_ok=True)
            written = 0
            with reader, target.open("xb") as out:
                while chunk := reader.read(1024**2):
                    written += len(chunk)
                    if written > available:
                        raise HTTPException(413, "Archive exceeds the extraction budget.")
                    out.write(chunk)
            remaining = available - written

        suffix = source.suffix.lower()
        if suffix == ".gz":
            name = source.stem
            if not sidecar_owner(name) and not name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
                name += ".pkt"
            target = reserve(name, 0)
            copy(gzip.open(source, "rb"), target)
        elif suffix == ".7z":
            import py7zr
            if remaining <= 0:
                raise HTTPException(413, "Archive exceeds the extraction budget.")
            with py7zr.SevenZipFile(source, max_extract_size=remaining) as archive:
                for item in archive.list():
                    if not (item.is_directory or item.is_file):
                        raise HTTPException(422, "Unsupported archive entry.")
                    reserve(item.filename, item.uncompressed, item.is_directory)
                archive.extractall(path=directory, enable_symlink=False)
            if any(p.is_symlink() or not p.is_file() or p.stat().st_size != size for p, size in outputs.items()):
                raise HTTPException(422, "Incomplete archive extraction.")
        else:
            if suffix == ".zip":
                opener = zipfile.ZipFile
            elif suffix == ".rar":
                import rarfile
                opener = rarfile.RarFile
            else:
                raise HTTPException(422, "Unsupported archive type.")
            with opener(source) as archive:
                for item in archive.infolist():
                    if suffix == ".zip" and stat.S_ISLNK(item.external_attr >> 16):
                        raise HTTPException(422, "Archive links are not supported.")
                    if suffix == ".rar" and (item.is_symlink() or item.file_redir):
                        raise HTTPException(422, "Archive links are not supported.")
                    target = reserve(item.filename, item.file_size, item.is_dir())
                    if target:
                        copy(archive.open(item), target)

        for path in sorted(outputs):
            if path.suffix.lower() in ARCHIVE_EXTS:
                extract(path, path.with_name(path.name + ".contents"), depth + 1)
            else:
                result.append(str(path))

    try:
        extract(Path(archive_path), Path(work_dir) / "step_0", 0)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422, "Cannot read this archive. Check the format and extraction tools.") from exc
    return result
