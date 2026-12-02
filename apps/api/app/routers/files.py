import hashlib
import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.config import settings
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import Client, Employee, FileAsset, Project, User
from app.schemas import FileRead, FileSharingUpdate
from app.storage import object_path

router = APIRouter(prefix="/files", tags=["private files"])

CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".txt": "text/plain; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
}


def _file_scope(statement, actor: User, db: Session):
    roles = {role.key for role in actor.roles}
    if roles.intersection({"CEO", "ADMIN"}):
        return statement
    if "DEPARTMENT_LEAD" in roles:
        department_ids = select(Employee.department_id).where(
            Employee.user_id == actor.id,
            Employee.is_active.is_(True),
            Employee.department_id.is_not(None),
        )
        team_user_ids = select(Employee.user_id).where(
            Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
        )
        related_clients = select(Project.client_id).where(
            Project.client_id.is_not(None),
            or_(
                Project.manager_user_id == actor.id,
                Project.department_id.in_(department_ids),
            ),
        )
        return statement.where(
            or_(
                FileAsset.owner_user_id == actor.id,
                FileAsset.owner_user_id.in_(team_user_ids),
                FileAsset.client_id.in_(related_clients),
            )
        )
    return statement.where(FileAsset.owner_user_id == actor.id)


def _is_safe_original_name(original_name: str) -> bool:
    return bool(original_name) and len(original_name) <= 255 and not any(
        ord(character) < 32 or ord(character) == 127 for character in original_name
    )


def _is_supported_content_type(extension: str, content_type: str | None) -> bool:
    if content_type is None:
        return False
    uploaded_type = content_type.split(";", 1)[0].strip().lower()
    supported_type = CONTENT_TYPES[extension].split(";", 1)[0]
    return uploaded_type == supported_type


def _is_valid_signature(extension: str, sample: bytes) -> bool:
    checks = {
        ".pdf": sample.startswith(b"%PDF-"),
        ".png": sample.startswith(b"\x89PNG\r\n\x1a\n"),
        ".jpg": sample.startswith(b"\xff\xd8\xff"),
        ".jpeg": sample.startswith(b"\xff\xd8\xff"),
        ".txt": b"\x00" not in sample,
        ".csv": b"\x00" not in sample,
    }
    return checks.get(extension, False)


@router.get("", response_model=list[FileRead])
def list_files(
    client_id: int | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("files.read")),
):
    if limit < 1 or limit > 100 or offset < 0:
        raise HTTPException(status_code=422, detail="Invalid pagination values")
    statement = select(FileAsset).order_by(FileAsset.created_at.desc()).limit(limit).offset(offset)
    if client_id is not None:
        statement = statement.where(FileAsset.client_id == client_id)
    return db.scalars(_file_scope(statement, actor, db)).all()


@router.post("", response_model=FileRead, status_code=201)
async def upload_file(
    request: Request,
    file: UploadFile = File(...),
    client_id: int | None = Form(default=None),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("files.create")),
    _csrf=Depends(require_csrf),
):
    if client_id is not None and not db.get(Client, client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    original_name = Path((file.filename or "").replace("\\", "/")).name.strip()
    extension = Path(original_name).suffix.lower()
    if not _is_safe_original_name(original_name) or extension not in CONTENT_TYPES:
        raise HTTPException(
            status_code=415, detail="Supported files are PDF, PNG, JPEG, TXT, and CSV"
        )
    if not _is_supported_content_type(extension, file.content_type):
        raise HTTPException(status_code=415, detail="File MIME type does not match its extension")

    object_key = f"{secrets.token_hex(32)}{extension}"
    target = object_path(object_key)
    digest = hashlib.sha256()
    size = 0
    sample = b""
    try:
        with target.open("xb") as output:
            while chunk := await file.read(64 * 1024):
                size += len(chunk)
                if size > settings.max_upload_bytes:
                    raise HTTPException(
                        status_code=413, detail="File is larger than the configured limit"
                    )
                if len(sample) < 16:
                    sample += chunk[: 16 - len(sample)]
                digest.update(chunk)
                output.write(chunk)
        if size == 0 or not _is_valid_signature(extension, sample):
            raise HTTPException(
                status_code=415, detail="File content does not match its supported type"
            )
        asset = FileAsset(
            object_key=object_key,
            original_name=original_name,
            content_type=CONTENT_TYPES[extension],
            byte_size=size,
            sha256=digest.hexdigest(),
            owner_user_id=actor.id,
            client_id=client_id,
        )
        db.add(asset)
        db.flush()
        record_audit(
            db,
            request,
            action="files.upload",
            resource_type="file",
            resource_id=asset.id,
            actor=actor,
            details={"client_id": client_id, "byte_size": size},
        )
        db.commit()
        db.refresh(asset)
        return asset
    except Exception:
        target.unlink(missing_ok=True)
        raise
    finally:
        await file.close()


@router.get("/{file_id}/download")
def download_file(
    file_id: int,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("files.read")),
):
    file = db.get(FileAsset, file_id)
    allowed_file_id = db.scalar(
        _file_scope(select(FileAsset.id).where(FileAsset.id == file_id), actor, db)
    )
    if not file or allowed_file_id is None:
        raise HTTPException(status_code=404, detail="File not found")
    path = object_path(file.object_key)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="File content is unavailable")
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=file.original_name,
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@router.patch("/{file_id}/sharing", response_model=FileRead)
def update_file_sharing(
    file_id: int,
    payload: FileSharingUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("projects.publish")),
    _csrf=Depends(require_csrf),
):
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can share files"
        )
    asset = db.get(FileAsset, file_id)
    if not asset:
        raise HTTPException(status_code=404, detail="File not found")
    if payload.client_shared and asset.client_id is None:
        raise HTTPException(status_code=409, detail="Link this file to a client before sharing it")
    asset.is_client_shared = payload.client_shared
    record_audit(
        db,
        request,
        action="files.client_sharing.update",
        resource_type="file",
        resource_id=asset.id,
        actor=actor,
        details={"client_shared": payload.client_shared},
    )
    db.commit()
    db.refresh(asset)
    return asset
