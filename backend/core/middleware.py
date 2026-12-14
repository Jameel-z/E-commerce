from fastapi import Request
from pathlib import Path
from starlette.responses import RedirectResponse
import shutil
from .config import settings

LIVE_STATIC_HOST = "api.961shop.com"
LIVE_STATIC_BASE = f"https://{LIVE_STATIC_HOST}/static"

# Uploads are stored under a new random file name every time, so a URL's
# content never changes.
STATIC_CACHE_CONTROL = "public, max-age=31536000, immutable"


async def static_fallback(request: Request, call_next):
    """Redirect /static/categories/* and /static/products/* requests to the live
    server when the file doesn't exist locally (images uploaded on the live server
    aren't present in the local dev tree)."""
    path = request.url.path
    # The live server must answer a missing file with 404, not redirect to itself.
    is_live_server = settings.DOMAIN.split(":")[0].lower() == LIVE_STATIC_HOST
    if not is_live_server and (
        path.startswith("/static/categories/") or path.startswith("/static/products/")
    ):
        relative = path[len("/static/"):]          # e.g. "products/13/img.webp"
        local_path = Path(settings.STATIC_DIR) / relative
        if not local_path.exists():
            return RedirectResponse(
                f"{LIVE_STATIC_BASE}/{relative}", status_code=302
            )
    return await call_next(request)


# Keep old name as alias so existing imports don't break
category_image_fallback = static_fallback


async def security_headers(request: Request, call_next):
    response = await call_next(request)
    # Stops a browser from treating an uploaded file as HTML or script.
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/static/"):
        if response.status_code == 200:
            response.headers["Cache-Control"] = STATIC_CACHE_CONTROL
        # Uploaded files are data: never a document that can run script.
        response.headers.setdefault(
            "Content-Security-Policy", "default-src 'none'; sandbox"
        )
    return response


async def cleanup_temp_files(request: Request, call_next):
    try:
        response = await call_next(request)
        return response
    finally:
        # Cleanup any temporary uploads
        temp_dir = Path(settings.STATIC_DIR) / "temp"
        if temp_dir.exists():
            shutil.rmtree(temp_dir)
            temp_dir.mkdir()
