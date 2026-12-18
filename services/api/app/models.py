"""SQLAlchemy database models - Part 1: Enums and base classes."""

from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped


class SiteStatus(str, Enum):
    """Site deployment status."""
    ACTIVE = "active"
    INACTIVE = "inactive"
    DEPLOYING = "deploying"


class ArticleStatus(str, Enum):
    """Article editorial workflow status."""
    DRAFT = "draft"
    UNDER_REVIEW = "under_review"
    REVIEWED = "reviewed"
    SCHEDULED = "scheduled"
    PUBLISHED = "published"
    ARCHIVED = "archived"


class UserRole(str, Enum):
    """User role in the editorial system."""
    READER = "reader"
    EDITOR = "editor"
    REVIEWER = "reviewer"
    ADMIN = "admin"


class Base(DeclarativeBase):
    """Base class for all models."""
    pass
