"""Central model registry so SQLAlchemy mappers and Alembic discover all tables."""

from app.db.session import Base
from app.modules.articles.models import Article, ArticleRevision, ArticleStatus, ArticleTag, Tag
from app.modules.audit.models import AuditLog
from app.modules.auth.models import User, UserRole
from app.modules.authors.models import Author
from app.modules.categories.models import Category
from app.modules.media.models import Media, MediaType
from app.modules.sites.models import Site, SiteStatus

__all__ = [
    "Base",
    "Site",
    "SiteStatus",
    "User",
    "UserRole",
    "Author",
    "Category",
    "Article",
    "ArticleStatus",
    "ArticleRevision",
    "Tag",
    "ArticleTag",
    "Media",
    "MediaType",
    "AuditLog",
]
