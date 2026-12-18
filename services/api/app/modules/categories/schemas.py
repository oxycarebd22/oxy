
from pydantic import BaseModel, ConfigDict, Field


class CategoryResponse(BaseModel):
    """Public category taxonomy item."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    parent_id: int | None = None
    slug: str
    name: str
    description: str | None = None
    icon: str | None = None
    color: str | None = None
    display_order: int
    meta_title: str | None = None
    meta_description: str | None = None


class CategoryCreate(BaseModel):
    """Admin: Create a new category."""

    parent_id: int | None = None
    slug: str = Field(..., min_length=1, max_length=100)
    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = None
    icon: str | None = Field(default=None, max_length=50)
    color: str | None = Field(default=None, pattern="^#[0-9a-fA-F]{6}$")
    display_order: int = Field(default=0, ge=0)
    is_active: bool = True
    meta_title: str | None = Field(default=None, max_length=60)
    meta_description: str | None = Field(default=None, max_length=160)


class CategoryUpdate(BaseModel):
    """Admin: Update an existing category."""

    parent_id: int | None = None
    slug: str | None = Field(default=None, min_length=1, max_length=100)
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = None
    icon: str | None = Field(default=None, max_length=50)
    color: str | None = Field(default=None, pattern="^#[0-9a-fA-F]{6}$")
    display_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    meta_title: str | None = Field(default=None, max_length=60)
    meta_description: str | None = Field(default=None, max_length=160)
