"""Compressed copies of decoded captures, so opening one does not run the decoder again."""
import gzip
import hashlib
import logging
import os
import shutil
import tempfile
import time
from pathlib import Path

from database import load_config

log = logging.getLogger(__name__)


def _limit():
    try:
        return int(float(os.environ.get("WPP_DECODED_CACHE_GIB") or 5) * 1024 ** 3)
    except ValueError:
        return 5 * 1024 ** 3


def _folder():
    return Path(load_config()["temp_dir"]) / "decoded"


def _digest(*parts):
    return hashlib.sha256("\0".join(map(str, parts)).encode("utf-8", "surrogatepass")).hexdigest()[:24]


def _source_tag(source):
    return _digest(os.path.normcase(os.path.realpath(source)))


def _decoder_state(wpp_path):
    """Change whenever the decoder is replaced, including its version-specific modules."""
    if not wpp_path:
        return ()
    folder = Path(wpp_path).parent
    files = [Path(wpp_path), *folder.glob("*.dll"), *folder.glob("Parsers/*.dll"), *folder.glob("*.config")]
    return sorted((f.name, f.stat().st_size, f.stat().st_mtime_ns) for f in files if f.is_file())


def locate(source, name, wpp_path):
    """Return where the decoded text of a capture belongs. Call it before decoding."""
    info = os.stat(source)
    state = _digest(info.st_size, info.st_mtime_ns, info.st_ctime_ns, _decoder_state(wpp_path))
    return _folder() / f"{_source_tag(source)}-{_digest(name)}-{state}.txt.gz"


def is_saved(target):
    try:
        os.utime(target)  # The least recently used copies are removed first.
        return _limit() > 0
    except OSError:
        return False


def save(target, txt_path):
    """Keep a copy when there is room. A failure here must never fail the import."""
    limit = _limit()
    staged = None
    try:
        if limit <= 0:
            return
        target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        if shutil.disk_usage(target.parent).free < os.path.getsize(txt_path):
            return
        handle, staged = tempfile.mkstemp(dir=target.parent, suffix=".tmp")
        with (os.fdopen(handle, "wb") as raw, open(txt_path, "rb") as text,
              gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=1) as packed):
            shutil.copyfileobj(text, packed, 1024 ** 2)
        if os.path.getsize(staged) > limit:
            return
        for old in target.parent.glob(target.name.rpartition("-")[0] + "-*"):
            _discard(old)
        os.replace(staged, target)
        _trim(target.parent, limit)
    except OSError as err:
        log.warning("Decoded text was not saved: %s", err)
    finally:
        if staged:
            _discard(Path(staged))


def forget(source):
    """Remove the copies of a capture that leaves the library."""
    try:
        for saved in _folder().glob(_source_tag(source) + "-*"):
            _discard(saved)
    except OSError as err:
        log.warning("Decoded text was not removed: %s", err)


def _discard(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        pass  # Windows keeps files that are being read. The next cleanup retries.


def _trim(folder, limit):
    saved = []
    for path in folder.iterdir():
        try:
            info = path.stat()
        except OSError:
            continue
        if path.suffix == ".tmp":
            if info.st_mtime < time.time() - 3600:
                _discard(path)
        else:
            saved.append((info.st_mtime, info.st_size, path))
    total = sum(size for _, size, _ in saved)
    for _, size, path in sorted(saved, key=lambda item: item[0]):
        if total <= limit:
            break
        _discard(path)
        total -= size
