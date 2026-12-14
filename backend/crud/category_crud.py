from sqlalchemy.orm import Session, joinedload
from typing import Optional, List
from .base_crud import CRUDBase
from models.category import Category
from schemas.category import CategoryCreate, CategoryUpdate

class CategoryCRUD(CRUDBase[Category, CategoryCreate, CategoryUpdate]):
    def get_by_name(self, db: Session, *, name: str) -> Optional[Category]:
        return db.query(self.model).filter(self.model.name == name).first()

    def get_tree(self, db: Session) -> List[Category]:
        """Return only top-level categories; children are loaded via relationship
        (ordered by sort_order, see Category.children)."""
        return (
            db.query(self.model)
            .filter(self.model.parent_id == None)
            .options(joinedload(self.model.children))
            .order_by(self.model.sort_order, self.model.name)
            .all()
        )

    def get_multi(self, db: Session, *, skip: int = 0, limit: int = 1000):
        """Flat list of all categories ordered by sort_order, then name."""
        return (
            db.query(self.model)
            .order_by(self.model.sort_order, self.model.name)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def ids_with_products(self, db: Session) -> set[int]:
        """IDs of categories that have at least one product directly in them."""
        from models.product import Product
        rows = (
            db.query(Product.category_id)
            .filter(Product.category_id.isnot(None))
            .distinct()
            .all()
        )
        return {row[0] for row in rows}

category_crud = CategoryCRUD(Category)
