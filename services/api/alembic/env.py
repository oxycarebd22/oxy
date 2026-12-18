"""Alembic environment configuration."""

from logging.config import fileConfig
import sys
from sqlalchemy import engine_from_config, pool
from app.db import get_database_url


def get_engine_config():
    """Get database URL from environment."""
    return {
        'url': get_database_url()
    }


# Alembic configuration
config = get_engine_config()

def include_object(object, name, type_, reflected, compare_to):
    """Include/exclude logic for migrations."""
    pass
