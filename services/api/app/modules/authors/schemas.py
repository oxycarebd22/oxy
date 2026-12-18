from pydantic import BaseModel, ConfigDict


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
