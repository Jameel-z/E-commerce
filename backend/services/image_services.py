# backend/services/image_services.py
import io
import os
import shutil
from fastapi import UploadFile, status, HTTPException
from PIL import Image
from pathlib import Path
from core.config import settings
import logging
from typing import Optional, List, Union

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Constants
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
ALLOWED_VIDEO_MIME_TYPES = {"video/mp4", "video/webm", "video/ogg", "video/quicktime"}
MAX_FILE_SIZE = 5 * 1024 * 1024       # 5 MB  (images)
MAX_VIDEO_SIZE = 50 * 1024 * 1024     # 50 MB (videos)
DEFAULT_PAGE_SIZE = 1000
MAX_PAGE_SIZE = 1000

# The stored extension decides the Content-Type the file is served with, so it
# comes from the verified content, never from the uploaded file name.
IMAGE_FORMAT_EXTENSIONS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
VIDEO_MIME_EXTENSIONS = {
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/ogg": ".ogv",
    "video/quicktime": ".mov",
}


def verified_image_extension(content: bytes) -> str:
    """Extension for ``content`` if it really is a JPEG, PNG or WebP image."""
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Max size: {MAX_FILE_SIZE // (1024 * 1024)}MB",
        )
    try:
        with Image.open(io.BytesIO(content)) as image:
            image_format = image.format
            image.verify()
    except Exception:
        image_format = None
    extension = IMAGE_FORMAT_EXTENSIONS.get(image_format or "")
    if extension is None:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Allowed: JPEG, PNG, WebP.",
        )
    return extension



class ImageService:
    @staticmethod
    async def save_product_image(file: UploadFile, product_id: int) -> str:
        """Save product image and return relative path"""
        logger.info(f"save_product_image called for product {product_id} with file: {file.filename}")
        
        # Create product directory if not exists
        product_dir = Path(settings.STATIC_DIR) / "products" / str(product_id)
        logger.info(f"Creating directory: {product_dir}")
        product_dir.mkdir(parents=True, exist_ok=True)

        content = await file.read()
        ext = verified_image_extension(content)
        filename = f"img_{os.urandom(4).hex()}{ext}"
        save_path = product_dir / filename

        try:
            with open(save_path, "wb") as buffer:
                buffer.write(content)
            logger.info(f"Saved product image: {save_path} ({len(content)} bytes)")
            return f"/products/{product_id}/{filename}"
        except Exception as e:
            try:
                if save_path.exists():
                    save_path.unlink()
            except Exception:
                pass
            logger.error(f"Failed to save product image: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to save image")

    @staticmethod
    async def save_category_image(file: UploadFile, category_id: int) -> str:
        """Save category image and return relative path"""
        category_dir = Path(settings.STATIC_DIR) / "categories" / str(category_id)
        category_dir.mkdir(parents=True, exist_ok=True)
        content = await file.read()
        ext = verified_image_extension(content)
        filename = f"img_{os.urandom(4).hex()}{ext}"
        save_path = category_dir / filename
        try:
            with open(save_path, "wb") as buffer:
                buffer.write(content)
            return f"/categories/{category_id}/{filename}"
        except Exception as e:
            if save_path.exists():
                save_path.unlink()
            logger.error(f"Failed to save category image: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to save category image")

    @staticmethod
    def delete_image(relative_path: str) -> bool:
        """Delete image file"""
        full_path = Path(settings.STATIC_DIR) / relative_path.lstrip('/')
        try:
            if full_path.exists():
                full_path.unlink()
                return True
            return False
        except Exception:
            return False
        
    @staticmethod
    async def delete_product_folder(product_id: int) -> None:
        """Delete the folder containing all images for a product"""
        product_dir = Path(settings.STATIC_DIR) / "products" / str(product_id)
        if product_dir.exists():
            try:
                shutil.rmtree(product_dir)
            except Exception as e:
                logger.error(f"Failed to delete product folder {product_dir}: {str(e)}")
                raise
        else:
            logger.warning(f"Product folder {product_dir} does not exist, nothing to delete.")

    @staticmethod
    async def save_banner_media(file: UploadFile) -> tuple[str, str]:
        """Save banner image or video; returns (relative_path, media_type)."""
        content_type = file.content_type or ""
        if content_type in ALLOWED_MIME_TYPES:
            media_type = "image"
            max_size = MAX_FILE_SIZE
        elif content_type in ALLOWED_VIDEO_MIME_TYPES:
            media_type = "video"
            max_size = MAX_VIDEO_SIZE
        else:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file type '{content_type}'. Allowed: JPEG, PNG, WebP, MP4, WebM.",
            )

        banner_dir = Path(settings.STATIC_DIR) / "banners"
        banner_dir.mkdir(parents=True, exist_ok=True)

        content = await file.read()
        if len(content) > max_size:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File too large. Max: {max_size // (1024 * 1024)} MB",
            )
        if media_type == "image":
            ext = verified_image_extension(content)
        else:
            ext = VIDEO_MIME_EXTENSIONS[content_type]
        filename = f"banner_{os.urandom(6).hex()}{ext}"
        save_path = banner_dir / filename

        try:
            with open(save_path, "wb") as buf:
                buf.write(content)
            return f"/banners/{filename}", media_type
        except HTTPException:
            raise
        except Exception as e:
            if save_path.exists():
                save_path.unlink()
            logger.error(f"Failed to save banner media: {e}")
            raise HTTPException(status_code=500, detail="Failed to save banner media")

    @staticmethod
    async def validate_image(file: Optional[UploadFile]) -> Optional[UploadFile]:
        """Validate image file type and size.
        returns none if file empty/none
        otherwise returns the file if valid"""
        # Handle empty/None files
        if not file or isinstance(file, str) or getattr(file, 'filename', '') == '':
            return None
        
        # Check MIME type
        if file.content_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_MIME_TYPES)}"
            )
        
        # The declared type comes from the client; the bytes decide.
        content = await file.read()
        verified_image_extension(content)
        await file.seek(0)

        return file
    

class FileValidator:
    @staticmethod
    async def validate_single(file: Union[UploadFile, str, None]) -> Optional[UploadFile]:
        if isinstance(file, str) or file is None or getattr(file, 'filename', '') == '':
            return None
        return await ImageService.validate_image(file)

    @staticmethod
    async def validate_multiple(files: List[Union[UploadFile, str]]) -> List[UploadFile]:
        validated = []
        for file in files:
            result = await FileValidator.validate_single(file)
            if result:
                validated.append(result)
        return validated