import enum

from sqlalchemy import Boolean, String, Text, UniqueConstraint
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.db.base import TimestampMixin


class SiteStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"


class Site(Base, TimestampMixin):
    __tablename__ = "sites"
    __table_args__ = (
        UniqueConstraint("domain", name="uq_sites_domain"),
        UniqueConstraint("site_id", name="uq_sites_site_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    site_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    domain: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    favicon_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    og_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[SiteStatus] = mapped_column(
        SQLEnum(SiteStatus),
        default=SiteStatus.ACTIVE,
        nullable=False
    )
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    articles: Mapped[list["Article"]] = relationship(back_populates="site", lazy="dynamic")
    categories: Mapped[list["Category"]] = relationship(back_populates="site", lazy="dynamic")
    authors: Mapped[list["Author"]] = relationship(back_populates="site", lazy="dynamic")
    users: Mapped[list["User"]] = relationship(back_populates="site", lazy="dynamic")
