import zipfile
import gzip
import shutil
import os

SQLITE_EXTS = (".db", ".sqlite", ".sqlite3")
RAW_SNIFF_EXTS = (".pkt", ".bin")
SNIFF_EXTS = RAW_SNIFF_EXTS + SQLITE_EXTS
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

def extract_single_archive(archive_path: str, dest_dir: str):
    low = archive_path.lower()
    os.makedirs(dest_dir, exist_ok=True)
    if low.endswith(".zip"):
        with zipfile.ZipFile(archive_path, "r") as zf:
            for m in zf.infolist():
                if not m.is_dir():
                    try: zf.extract(m, dest_dir)
                    except Exception: pass
    elif low.endswith(".gz"):
        out_name = os.path.splitext(os.path.basename(archive_path))[0]
        if not out_name.lower().endswith(SNIFF_EXTS + ARCHIVE_EXTS):
            out_name += ".pkt"
        with gzip.open(archive_path, "rb") as f_in, open(os.path.join(dest_dir, out_name), "wb") as f_out:
            shutil.copyfileobj(f_in, f_out)
    elif low.endswith(".7z"):
        import py7zr
        with py7zr.SevenZipFile(archive_path, mode="r") as z:
            z.extractall(path=dest_dir)
    elif low.endswith(".rar"):
        import rarfile
        with rarfile.RarFile(archive_path) as rf:
            for m in rf.infolist():
                if not m.isdir():
                    try: rf.extract(m, dest_dir)
                    except Exception: pass

def extract_all_nested(archive_path: str, work_dir: str) -> list:
    extract_single_archive(archive_path, os.path.join(work_dir, "step_0"))
    step = 1
    while step <= 10:
        nested = [os.path.join(r, f) for r, _, fs in os.walk(work_dir) for f in fs if f.lower().endswith(ARCHIVE_EXTS)]
        if not nested:
            break
        for arch in nested:
            extract_single_archive(arch, os.path.join(work_dir, f"step_{step}_{abs(hash(arch))}"))
            os.remove(arch)
        step += 1
    return [os.path.join(r, f) for r, _, fs in os.walk(work_dir) for f in sorted(fs)]
