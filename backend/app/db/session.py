import json
import logging
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional
import asyncpg
from app.core.config import settings

logger = logging.getLogger("nexa.db")


async def init_connection(connection: asyncpg.Connection) -> None:
    """Configure JSONB so asyncpg accepts native Python lists and dictionaries."""
    await connection.set_type_codec(
        "jsonb",
        encoder=json.dumps,
        decoder=json.loads,
        schema="pg_catalog",
    )


class DatabasePool:
    def __init__(self):
        self.pool: Optional[asyncpg.Pool] = None

    async def connect(self):
        """Initializes the PostgreSQL connection pool."""
        try:
            logger.info(
                f"Connecting to PostgreSQL at {settings.POSTGRES_SERVER}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}..."
            )
            # Custom encoder/decoder for jsonb if needed
            self.pool = await asyncpg.create_pool(
                user=settings.POSTGRES_USER,
                password=settings.POSTGRES_PASSWORD,
                database=settings.POSTGRES_DB,
                host=settings.POSTGRES_SERVER,
                port=settings.POSTGRES_PORT,
                min_size=2,
                max_size=20,
                init=init_connection,
            )
            logger.info("PostgreSQL connection pool established successfully.")
        except Exception as e:
            logger.error(f"Failed to connect to PostgreSQL: {e}")
            self.pool = None

    async def disconnect(self):
        """Closes the PostgreSQL connection pool."""
        if self.pool:
            logger.info("Closing PostgreSQL connection pool...")
            await self.pool.close()
            self.pool = None

    async def fetch_all(self, query: str, *args: Any) -> List[Dict[str, Any]]:
        """Executes a raw SQL DQL query and returns all matching records as dictionaries."""
        if not self.pool:
            raise RuntimeError("Database pool is not connected.")
        async with self.pool.acquire() as conn:
            records = await conn.fetch(query, *args)
            return [dict(record) for record in records]

    @asynccontextmanager
    async def transaction(self, *, isolation: Optional[str] = None):
        """Keep related statements on one connection and roll back on failure."""
        if not self.pool:
            raise RuntimeError("Database pool is not connected.")
        async with self.pool.acquire() as connection:
            async with connection.transaction(isolation=isolation):
                yield connection

    async def fetch_one(self, query: str, *args: Any) -> Optional[Dict[str, Any]]:
        """Executes a raw SQL DQL query and returns a single matching record as a dictionary."""
        if not self.pool:
            raise RuntimeError("Database pool is not connected.")
        async with self.pool.acquire() as conn:
            record = await conn.fetchrow(query, *args)
            return dict(record) if record else None

    async def fetch_val(self, query: str, *args: Any) -> Any:
        """Executes a raw SQL query and returns a single scalar value."""
        if not self.pool:
            raise RuntimeError("Database pool is not connected.")
        async with self.pool.acquire() as conn:
            return await conn.fetchval(query, *args)

    async def execute(self, query: str, *args: Any) -> str:
        """Executes a raw SQL DDL or DML statement (INSERT, UPDATE, DELETE)."""
        if not self.pool:
            raise RuntimeError("Database pool is not connected.")
        async with self.pool.acquire() as conn:
            return await conn.execute(query, *args)


db = DatabasePool()


async def get_db():
    """Dependency for obtaining the active database executor."""
    return db

