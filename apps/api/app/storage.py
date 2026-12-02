import re
from pathlib import Path

from fastapi import HTTPException

from app.config import settings

OBJECT_KEY_PATTERN = re.compile(r"^[a-f0-9]{64}\.[a-z0-9]{1,8}$")


def storage_root() -> Path:
    root = Path(settings.upload_dir).expanduser().resolve()
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    return root


def object_path(object_key: str) -> Path:
    if not OBJECT_KEY_PATTERN.fullmatch(object_key):
        raise HTTPException(status_code=404, detail="File not found")
    root = storage_root()
    path = (root / object_key).resolve()
    if not path.is_relative_to(root):
        raise HTTPException(status_code=404, detail="File not found")
    return path
