
from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class AuthorResponse(BaseModel):
    """Public author profile response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    bio: str | None = None
    avatar_url: str | None = None
    twitter_url: str | None = None
    linkedin_url: str | None = None
    github_url: str | None = None
    website_url: str | None = None


class AuthorCreate(BaseModel):
    """Admin: Create a new author."""

    user_id: int | None = None
    slug: str = Field(..., min_length=1, max_length=100)
    name: str = Field(..., min_length=1, max_length=100)
    bio: str | None = None
    avatar_url: HttpUrl | None = None
    twitter_url: HttpUrl | None = None
    linkedin_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    website_url: HttpUrl | None = None
    is_active: bool = True


class AuthorUpdate(BaseModel):
    """Admin: Update an existing author."""

    user_id: int | None = None
    slug: str | None = Field(default=None, min_length=1, max_length=100)
    name: str | None = Field(default=None, min_length=1, max_length=100)
    bio: str | None = None
    avatar_url: HttpUrl | None = None
    twitter_url: HttpUrl | None = None
    linkedin_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    website_url: HttpUrl | None = None
    is_active: bool | None = None
