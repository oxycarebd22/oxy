"""Alembic migration environment configuration."""
import sys
from pathlib import Path

from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool

from alembic import context
# Add the parent directory to the Python path
sys.path.append(str(Path(__file__).resolve().parents[1]))

# Explicitly load the .env file from the parent directory
from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).resolve().parents[1] / ".env")

from app.core.config import settings
from app.db.models import Base

config = context.config

# Debug output
print("Config file:", config.config_file_name)
print("Script location:", config.get_option("script_location"))
print("Prepend sys path:", config.get_option("prepend_sys_path"))
print("Database URL:", config.get_option("sqlalchemy.url"))

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)
# Explicitly set script_location to the alembic directory
config.set_main_option("script_location", "D:/project/oxy/services/api/alembic")

target_metadata = Base.metadata

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()