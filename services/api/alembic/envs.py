"""Alembic environment setup for database migrations."""

import sys
from pathlib import Path

# Get the path to add scripts directory to sys.path
alembic_script_location = Path(__file__).parent
sys.path.insert(0, str(alembic_script_location))


def run_migrations_online():
    """Run migrations in 'online' mode with current database."""
    from app.models_index import Base  # noqa: F401
    config = get_engine_config()
    connectable = engine_from_config(
        config,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        contexts_manager = MigrationsContext.configure(
            connection,
            model_metadata_revision_env='head',
        )
        contexts_manager.set_current_context()
