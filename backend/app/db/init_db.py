import asyncio
import os
import sys
import logging
import asyncpg
from app.core.config import settings
from app.db.sql_loader import SCHEMA_FILE

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("nexa.init_db")


async def init_database():
    """
    Executes the DDL schema in `database/schema/01_init_schema.sql`
    to initialize all tables, types, and indexes in PostgreSQL.
    """
    logger.info(f"Target Database: {settings.POSTGRES_DB} on {settings.POSTGRES_SERVER}:{settings.POSTGRES_PORT}")

    if not os.path.exists(SCHEMA_FILE):
        logger.error(f"Schema file not found at {SCHEMA_FILE}")
        return

    with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    # If the file is still blank (only comments), warn the user
    sql_lines = [
        line.strip()
        for line in schema_sql.splitlines()
        if line.strip() and not line.strip().startswith("--")
    ]
    if not sql_lines:
        logger.warning(
            "Schema file `database/schema/01_init_schema.sql` is currently blank or contains only comments. "
            "Please paste the DDL schema provided in `database/SQL_QUERIES_GUIDE.md`!"
        )
        return

    try:
        conn = await asyncpg.connect(
            user=settings.POSTGRES_USER,
            password=settings.POSTGRES_PASSWORD,
            database=settings.POSTGRES_DB,
            host=settings.POSTGRES_SERVER,
            port=settings.POSTGRES_PORT,
        )
        logger.info("Connected to PostgreSQL. Executing DDL schema...")
        await conn.execute(schema_sql)
        await conn.close()
        logger.info("Database schema initialized successfully!")
    except Exception as e:
        logger.error(f"Failed to execute schema SQL: {e}")


if __name__ == "__main__":
    asyncio.run(init_database())

