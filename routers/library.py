"""Coordinate library updates in the single server process, before spawning workers."""
from contextlib import contextmanager
from threading import Lock, RLock

from fastapi import HTTPException

_writer = RLock()
_state = Lock()
_uploads = 0
_configuring = False


@contextmanager
def library_change(*, settings=False, wait=False):
    """Sync handlers only. A batch may call another import handler on the same thread."""
    global _configuring
    if not _writer.acquire(blocking=wait):
        raise HTTPException(409, "A library update is already in progress.")
    try:
        if settings:
            with _state:
                if _uploads:
                    raise HTTPException(409, "Wait for uploads to finish before changing settings.")
                _configuring = True
        yield
    finally:
        if settings:
            with _state:
                _configuring = False
        _writer.release()


@contextmanager
def capture_upload():
    global _uploads
    with _state:
        if _configuring:
            raise HTTPException(409, "Settings are changing. Retry the upload.")
        _uploads += 1
    try:
        yield
    finally:
        with _state:
            _uploads -= 1


def library_busy():
    with _state:
        if _uploads or not _writer.acquire(blocking=False):
            return True
        _writer.release()
        return False
