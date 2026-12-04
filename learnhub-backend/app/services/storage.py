import os
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status

from app.config import get_settings

settings = get_settings()


class StorageService:
    """Abstracted storage service supporting local filesystem now and AWS S3 in future."""

    def __init__(self) -> None:
        self.provider = settings.STORAGE_PROVIDER
        self.base_upload_dir = Path(settings.UPLOAD_DIR)
        self.base_upload_dir.mkdir(parents=True, exist_ok=True)

    async def save_file(
        self,
        file: UploadFile,
        subdir: str,
        allowed_extensions: set[str],
        max_size_mb: int = 50,
    ) -> tuple[str, str]:
        """Save an uploaded file and return (public_url, storage_provider)."""
        if not file.filename:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing filename")

        ext = Path(file.filename).suffix.lower()
        if ext not in allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(allowed_extensions))}",
            )

        content = await file.read()
        max_bytes = max_size_mb * 1024 * 1024
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {max_size_mb} MB",
            )

        if self.provider == "s3":
            # Architecture hook for future AWS S3 boto3 upload
            raise HTTPException(
                status_code=status.HTTP_501_NOT_IMPLEMENTED,
                detail="S3 storage provider requires boto3 credentials configuration",
            )

        target_dir = self.base_upload_dir / subdir
        target_dir.mkdir(parents=True, exist_ok=True)
        unique_name = f"{uuid.uuid4().hex}{ext}"
        target_path = target_dir / unique_name

        with open(target_path, "wb") as f:
            f.write(content)

        public_url = f"/uploads/{subdir}/{unique_name}"
        return public_url, "local"

    def delete_local_file(self, public_url: Optional[str]) -> None:
        if not public_url or not public_url.startswith("/uploads/"):
            return
        relative_path = public_url.removeprefix("/uploads/")
        file_path = self.base_upload_dir / relative_path
        if file_path.exists() and file_path.is_file():
            os.remove(file_path)


storage_service = StorageService()
