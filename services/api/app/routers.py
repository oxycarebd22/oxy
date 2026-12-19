"""Versioned API route aggregation."""

from fastapi import APIRouter

from app.modules.articles.admin_router import router as admin_articles_router
from app.modules.articles.admin_tags_router import router as admin_tags_router
from app.modules.articles.router import router as articles_router
from app.modules.auth.router import router as auth_router
from app.modules.authors.admin_router import router as admin_authors_router
from app.modules.authors.router import router as authors_router
from app.modules.categories.admin_router import router as admin_categories_router
from app.modules.categories.router import router as categories_router
from app.modules.contact.router import router as contact_router
from app.modules.health.router import router as health_router
from app.modules.media.router import router as media_router
from app.modules.newsletter.router import router as newsletter_router
from app.modules.sites.router import router as sites_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(sites_router)
api_router.include_router(categories_router)
api_router.include_router(admin_categories_router)
api_router.include_router(authors_router)
api_router.include_router(admin_authors_router)
api_router.include_router(articles_router)
api_router.include_router(admin_articles_router)
api_router.include_router(admin_tags_router)
api_router.include_router(media_router)
api_router.include_router(contact_router)
api_router.include_router(newsletter_router)
