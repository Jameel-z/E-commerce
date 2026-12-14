from fastapi import APIRouter, Depends, HTTPException, status, Path, File, Form, Query, UploadFile, Body
from fastapi.encoders import jsonable_encoder
from typing import Optional, Union
from sqlalchemy.orm import Session
from pydantic import BaseModel as PydanticBaseModel, Field

from database import get_db
from schemas.category import Category, CategoryCreate, CategoryUpdate
from crud.category_crud import category_crud
from core.security import get_current_active_user, require_admin
from core.cache import cache_get, cache_set, cache_delete
from schemas.user import User
from services.image_services import ImageService, FileValidator

CATEGORY_CACHE_KEYS = ("categories:all", "categories:featured", "categories:rows", "categories:tree")
STOCKED_SUFFIX = ":stocked"

WithProducts = Query(
    False,
    description="Only categories that have products, directly or in a sub-category.",
)


def _invalidate_category_cache():
    cache_delete(*CATEGORY_CACHE_KEYS, *(key + STOCKED_SUFFIX for key in CATEGORY_CACHE_KEYS))


def _only_stocked(categories: list[dict], stocked_ids: set[int]) -> list[dict]:
    """Drop categories with no products of their own and none in their
    sub-categories, so the storefront never links to an empty listing."""
    kept = []
    for category in categories:
        children = _only_stocked(category.get("children") or [], stocked_ids)
        if category["id"] in stocked_ids or children:
            kept.append({**category, "children": children})
    return kept


def _cached_categories(db: Session, key: str, with_products: bool, load) -> list[dict]:
    cache_key = key + STOCKED_SUFFIX if with_products else key
    cached = cache_get(cache_key)
    if cached is not None:
        return cached
    data = jsonable_encoder(load())
    if with_products:
        data = _only_stocked(data, category_crud.ids_with_products(db))
    cache_set(cache_key, data, ttl=300)
    return data

class HomepageToggle(PydanticBaseModel):
    show_on_homepage: bool
    homepage_order: int = 0

class RowPinsPayload(PydanticBaseModel):
    product_ids: list[int] = []

class CategoryRowToggle(PydanticBaseModel):
    show_category_row: bool
    category_row_order: int = 0

class ReorderPayload(PydanticBaseModel):
    category_ids: list[int] = Field(..., min_length=1)

router = APIRouter(
    prefix="/categories",
    responses={
        404: {"description": "Category not found"},
        400: {"description": "Invalid request data"}
    }
)

@router.get("/", response_model=list[Category], status_code=status.HTTP_200_OK)
def get_categories(with_products: bool = WithProducts, db: Session = Depends(get_db)):
    """Flat list of all categories (public)."""
    return _cached_categories(db, "categories:all", with_products, lambda: category_crud.get_multi(db))

@router.get("/category-rows", response_model=list[Category], status_code=status.HTTP_200_OK)
def get_category_rows(with_products: bool = WithProducts, db: Session = Depends(get_db)):
    """Parent categories with show_category_row=True, ordered by category_row_order."""
    from models.category import Category as CategoryModel

    def load():
        return (
            db.query(CategoryModel)
            .filter(CategoryModel.show_category_row == True, CategoryModel.parent_id == None)
            .order_by(CategoryModel.category_row_order)
            .all()
        )

    return _cached_categories(db, "categories:rows", with_products, load)

@router.get("/featured", response_model=list[Category], status_code=status.HTTP_200_OK)
def get_featured_categories(with_products: bool = WithProducts, db: Session = Depends(get_db)):
    """Categories marked to show on homepage, ordered by homepage_order."""
    from models.category import Category as CategoryModel

    def load():
        return (
            db.query(CategoryModel)
            .filter(CategoryModel.show_on_homepage == True)
            .order_by(CategoryModel.homepage_order)
            .all()
        )

    return _cached_categories(db, "categories:featured", with_products, load)

@router.get("/tree", response_model=list[Category], status_code=status.HTTP_200_OK)
def get_category_tree(with_products: bool = WithProducts, db: Session = Depends(get_db)):
    """Tree of top-level categories with their children (public)."""
    return _cached_categories(db, "categories:tree", with_products, lambda: category_crud.get_tree(db))

@router.post("/", response_model=Category, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_category(
    name: str = Form(..., min_length=2, max_length=50),
    parent_id: Optional[int] = Form(None),
    image: Union[UploadFile, str, None] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    formatted_name = name.strip().title()
    existing = category_crud.get_by_name(db, name=formatted_name)
    if existing:
        raise HTTPException(status_code=400, detail="Category with this name already exists")
    if parent_id:
        parent = category_crud.get(db, id=parent_id)
        if not parent:
            raise HTTPException(status_code=404, detail="Parent category not found")
        if parent.parent_id is not None:
            raise HTTPException(status_code=400, detail="Only one level of nesting is allowed")

    category_in = CategoryCreate(name=formatted_name, parent_id=parent_id)
    db_category = category_crud.create(db, obj_in=category_in)

    validated_image = await FileValidator.validate_single(image)
    if validated_image:
        image_url = await ImageService.save_category_image(validated_image, db_category.id)
        db_category.image_url = image_url
        db.commit()
        db.refresh(db_category)

    _invalidate_category_cache()
    return db_category

@router.put("/{category_id}", response_model=Category, status_code=status.HTTP_200_OK, dependencies=[Depends(require_admin)])
async def update_category(
    category_id: int = Path(..., gt=0),
    name: Optional[str] = Form(None),
    parent_id: Optional[int] = Form(None),
    image: Union[UploadFile, str, None] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    db_category = category_crud.get(db, id=category_id)
    if not db_category:
        raise HTTPException(status_code=404, detail="Category not found")

    if name is not None:
        formatted_name = name.strip().title()
        existing = category_crud.get_by_name(db, name=formatted_name)
        if existing and existing.id != category_id:
            raise HTTPException(status_code=400, detail="Category with this name already exists")
        db_category.name = formatted_name

    if parent_id is not None:
        if parent_id == 0:
            db_category.parent_id = None
        else:
            parent = category_crud.get(db, id=parent_id)
            if not parent:
                raise HTTPException(status_code=404, detail="Parent category not found")
            if parent.parent_id is not None:
                raise HTTPException(status_code=400, detail="Only one level of nesting is allowed")
            db_category.parent_id = parent_id

    validated_image = await FileValidator.validate_single(image)
    if validated_image:
        if db_category.image_url:
            ImageService.delete_image(db_category.image_url)
        db_category.image_url = await ImageService.save_category_image(validated_image, category_id)

    db.commit()
    db.refresh(db_category)
    _invalidate_category_cache()
    return db_category

@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_category(
    category_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    category = category_crud.get(db, id=category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    if category.image_url:
        ImageService.delete_image(category.image_url)
    category_crud.remove(db, id=category_id)
    _invalidate_category_cache()

@router.patch(
    "/reorder",
    response_model=list[Category],
    dependencies=[Depends(require_admin)],
    summary="Reorder a set of sibling categories (same parent level)",
)
def reorder_categories(
    payload: ReorderPayload = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Persists display order for the given category ids. Pass the full list of
    sibling ids (all top-level categories, or all children of one parent) in
    their desired order; each gets sort_order = its position in the list.
    """
    from models.category import Category as CategoryModel
    categories = (
        db.query(CategoryModel)
        .filter(CategoryModel.id.in_(payload.category_ids))
        .all()
    )
    cat_map = {c.id: c for c in categories}
    for order, cat_id in enumerate(payload.category_ids):
        if cat_id in cat_map:
            cat_map[cat_id].sort_order = order
    db.commit()
    _invalidate_category_cache()
    ordered = [cat_map[cid] for cid in payload.category_ids if cid in cat_map]
    for c in ordered:
        db.refresh(c)
    return ordered

@router.get(
    "/{category_id}/row-pins",
    response_model=list[int],
    summary="Get pinned product IDs for a category row",
)
def get_row_pins(
    category_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    from models.category_row_pin import CategoryRowPin
    pins = (
        db.query(CategoryRowPin.product_id)
        .filter(CategoryRowPin.category_id == category_id)
        .order_by(CategoryRowPin.pin_order)
        .all()
    )
    return [p[0] for p in pins]

@router.put(
    "/{category_id}/row-pins",
    response_model=list[int],
    dependencies=[Depends(require_admin)],
    summary="Set pinned products for a category row",
)
def set_row_pins(
    category_id: int = Path(..., gt=0),
    payload: RowPinsPayload = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    from models.category_row_pin import CategoryRowPin
    db.query(CategoryRowPin).filter(CategoryRowPin.category_id == category_id).delete()
    for order, product_id in enumerate(payload.product_ids):
        db.add(CategoryRowPin(category_id=category_id, product_id=product_id, pin_order=order))
    db.commit()
    _invalidate_category_cache()
    return payload.product_ids

@router.patch(
    "/{category_id}/category-row",
    response_model=Category,
    dependencies=[Depends(require_admin)],
    summary="Toggle category product row on homepage",
)
def set_category_row(
    category_id: int = Path(..., gt=0),
    payload: CategoryRowToggle = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    from models.category import Category as CategoryModel
    category = db.query(CategoryModel).filter(CategoryModel.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    category.show_category_row = payload.show_category_row
    category.category_row_order = payload.category_row_order
    db.commit()
    db.refresh(category)
    _invalidate_category_cache()
    return category

@router.patch(
    "/{category_id}/featured",
    response_model=Category,
    dependencies=[Depends(require_admin)],
    summary="Toggle category homepage visibility",
)
def set_category_featured(
    category_id: int = Path(..., gt=0),
    payload: HomepageToggle = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    from models.category import Category as CategoryModel
    category = db.query(CategoryModel).filter(CategoryModel.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    category.show_on_homepage = payload.show_on_homepage
    category.homepage_order = payload.homepage_order
    db.commit()
    db.refresh(category)
    _invalidate_category_cache()
    return category
