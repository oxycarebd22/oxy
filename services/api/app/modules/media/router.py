import os
import uuid
from typing import Optional

try:
    import magic
    HAS_MAGIC = True
except ImportError:
    HAS_MAGIC = False
    magic = None

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.dependencies.auth import require_editor_or_above
from app.dependencies.site import get_current_site
from app.modules.media.models import Media, MediaType
from app.modules.sites.models import Site

router = APIRouter(prefix="/admin/media", tags=["Admin - Media"])


ALLOWED_MIME_TYPES = {
    "image/jpeg": MediaType.IMAGE,
    "image/png": MediaType.IMAGE,
    "image/gif": MediaType.IMAGE,
    "image/webp": MediaType.IMAGE,
    "video/mp4": MediaType.VIDEO,
    "video/webm": MediaType.VIDEO,
    "video/quicktime": MediaType.VIDEO,
    "application/pdf": MediaType.DOCUMENT,
    "application/msword": MediaType.DOCUMENT,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": MediaType.DOCUMENT,
    "audio/mpeg": MediaType.AUDIO,
    "audio/wav": MediaType.AUDIO,
    "audio/ogg": MediaType.AUDIO,
}

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10MB for images


def sanitize_filename(filename: str) -> str:
    """Return a safe basename for storage; reject path traversal attempts."""
    name = os.path.basename(filename)
    if not name or name in (".", ".."):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename",
        )
    if "/" in name or "\\" in name or "\x00" in name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename",
        )
    return name


def validate_file(file: UploadFile) -> tuple[MediaType, int]:
    """Validate file type and size, return media type and file size."""
    content = file.file.read(8192)
    file.file.seek(0)

    if HAS_MAGIC:
        mime_type = magic.from_buffer(content, mime=True)
    else:
        # Fallback: use file extension or content-type header
        mime_type = file.content_type or "application/octet-stream"
    
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type {mime_type} not allowed",
        )

    media_type = ALLOWED_MIME_TYPES[mime_type]

    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size {file_size} exceeds maximum {MAX_FILE_SIZE}",
        )

    if media_type == MediaType.IMAGE and file_size > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image size {file_size} exceeds maximum {MAX_IMAGE_SIZE}",
        )

    return media_type, file_size


def get_file_dimensions(file: UploadFile, media_type: MediaType) -> tuple[Optional[int], Optional[int], Optional[int]]:
    """Extract dimensions/duration from file."""
    width = height = duration = None

    if media_type == MediaType.IMAGE:
        try:
            from PIL import Image
            file.file.seek(0)
            img = Image.open(file.file)
            width, height = img.size
            file.file.seek(0)
        except Exception:
            pass

    elif media_type in (MediaType.VIDEO, MediaType.AUDIO):
        try:
            import json
            import subprocess
            file.file.seek(0)
            result = subprocess.run(
                ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_streams", "-i", "-"],
                input=file.file.read(),
                capture_output=True,
                timeout=30,
            )
            file.file.seek(0)
            if result.returncode == 0:
                data = json.loads(result.stdout)
                for stream in data.get("streams", []):
                    if stream.get("codec_type") == "video":
                        width = stream.get("width")
                        height = stream.get("height")
                    if stream.get("codec_type") in ("video", "audio"):
                        dur = stream.get("duration")
                        if dur and not duration:
                            duration = int(float(dur))
        except Exception:
            pass

    return width, height, duration


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_media(
    file: UploadFile = File(...),
    article_id: Optional[int] = None,
    alt_text: Optional[str] = None,
    caption: Optional[str] = None,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    current_user = Depends(require_editor_or_above),
):
    """Upload a media file with validation (editor+)."""
    media_type, file_size = validate_file(file)

    safe_filename = sanitize_filename(file.filename)
    storage_key = f"{current_site.site_id}/{current_user.id}/{uuid.uuid4().hex}_{safe_filename}"

    width, height, duration = get_file_dimensions(file, media_type)

    if HAS_MAGIC:
        mime_type = file.content_type or magic.from_buffer(file.file.read(1024), mime=True)
    else:
        mime_type = file.content_type or "application/octet-stream"
    file.file.seek(0)

    media = Media(
        site_id=current_site.id,
        article_id=article_id,
        uploaded_by_id=current_user.id,
        storage_key=storage_key,
        original_filename=file.filename,
        mime_type=mime_type,
        media_type=media_type,
        file_size=file_size,
        width=width,
        height=height,
        duration=duration,
        alt_text=alt_text,
        caption=caption,
        is_processed=False,
    )

    upload_dir = os.path.join(settings.MEDIA_ROOT or "/tmp/media", storage_key)
    os.makedirs(os.path.dirname(upload_dir), exist_ok=True)

    file.file.seek(0)
    with open(upload_dir, "wb") as f:
        content = await file.read()
        f.write(content)

    media.is_processed = True
    db.add(media)
    db.commit()
    db.refresh(media)

    return {
        "id": media.id,
        "storage_key": media.storage_key,
        "url": f"/media/{media.storage_key}",
        "media_type": media.media_type.value,
        "file_size": media.file_size,
        "width": media.width,
        "height": media.height,
        "duration": media.duration,
    }


@router.get("")
def list_media(
    article_id: Optional[int] = None,
    media_type: Optional[MediaType] = None,
    page: int = 1,
    page_size: int = 20,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
):
    """List media files (editor+)."""
    from sqlalchemy import func

    from app.dependencies.pagination import PaginationParams

    pagination = PaginationParams(page=page, page_size=page_size)

    stmt = select(Media).where(Media.site_id == current_site.id)
    count_stmt = select(func.count(Media.id)).where(Media.site_id == current_site.id)

    if article_id:
        stmt = stmt.where(Media.article_id == article_id)
        count_stmt = count_stmt.where(Media.article_id == article_id)

    if media_type:
        stmt = stmt.where(Media.media_type == media_type)
        count_stmt = count_stmt.where(Media.media_type == media_type)

    stmt = stmt.order_by(Media.created_at.desc()).offset(pagination.offset).limit(pagination.page_size)

    total = int(db.scalar(count_stmt) or 0)
    media_files = list(db.scalars(stmt).all())
    pages = (total + pagination.page_size - 1) // pagination.page_size if total > 0 else 0

    return {
        "items": [
            {
                "id": m.id,
                "storage_key": m.storage_key,
                "original_filename": m.original_filename,
                "mime_type": m.mime_type,
                "media_type": m.media_type.value,
                "file_size": m.file_size,
                "width": m.width,
                "height": m.height,
                "duration": m.duration,
                "alt_text": m.alt_text,
                "caption": m.caption,
                "article_id": m.article_id,
                "created_at": m.created_at,
            }
            for m in media_files
        ],
        "total": total,
        "page": pagination.page,
        "page_size": pagination.page_size,
        "pages": pages,
    }


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_media(
    media_id: int,
    current_site: Site = Depends(get_current_site),
    db: Session = Depends(get_db),
    _current_user = Depends(require_editor_or_above),
):
    """Delete a media file (editor+)."""
    media = db.scalar(
        select(Media).where(
            Media.id == media_id,
            Media.site_id == current_site.id,
        )
    )
    if not media:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Media not found",
        )

    if media.article_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete media attached to an article",
        )

    file_path = os.path.join(settings.MEDIA_ROOT or "/tmp/media", media.storage_key)
    if os.path.exists(file_path):
        os.remove(file_path)

    db.delete(media)
    db.commit()
