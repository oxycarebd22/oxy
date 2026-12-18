from pydantic import BaseModel, ConfigDict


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
