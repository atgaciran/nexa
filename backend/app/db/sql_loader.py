import os
import re
from typing import Dict, Optional
import logging

logger = logging.getLogger("nexa.sql_loader")

# Base directory for database queries
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", "..", ".."))
DATABASE_DIR = os.path.join(PROJECT_ROOT, "database")
QUERIES_DIR = os.path.join(DATABASE_DIR, "queries")
SCHEMA_FILE = os.path.join(DATABASE_DIR, "schema", "01_init_schema.sql")


class SqlQueryRegistry:
    """
    Loads raw SQL queries from the database/queries/ directory.
    Queries are defined with a header comment: `-- name: <query_name>`
    """

    def __init__(self, queries_dir: str = QUERIES_DIR):
        self.queries_dir = queries_dir
        self._queries: Dict[str, str] = {}
        self.load_all()

    def load_all(self):
        """Scans queries_dir and parses all .sql files."""
        if not os.path.isdir(self.queries_dir):
            logger.warning(f"Queries directory not found: {self.queries_dir}")
            return

        for filename in os.listdir(self.queries_dir):
            if filename.endswith(".sql"):
                file_path = os.path.join(self.queries_dir, filename)
                self._parse_sql_file(file_path)

    def _parse_sql_file(self, file_path: str):
        """Extracts named queries from a single SQL file."""
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()

            # Split on `-- name: <name>`
            pattern = re.compile(r"^--\s*name:\s*([a-zA-Z0-9_]+)\s*$", re.MULTILINE)
            matches = list(pattern.finditer(content))

            for i, match in enumerate(matches):
                query_name = match.group(1).strip()
                start_pos = match.end()
                end_pos = matches[i + 1].start() if i + 1 < len(matches) else len(content)

                query_body = content[start_pos:end_pos].strip()
                # Remove extra trailing semicolons or whitespace
                if query_body:
                    self._queries[query_name] = query_body
                    logger.debug(f"Loaded SQL query: '{query_name}' from {os.path.basename(file_path)}")

        except Exception as e:
            logger.error(f"Error loading SQL file {file_path}: {e}")

    def get(self, query_name: str, fallback_sql: Optional[str] = None) -> str:
        """
        Retrieves a loaded SQL query by name.
        If the file has not yet been filled by the user, returns fallback_sql if provided.
        """
        query = self._queries.get(query_name)
        if query and query.strip():
            return query
        if fallback_sql:
            return fallback_sql.strip()
        raise KeyError(
            f"SQL query '{query_name}' not found or empty. Please ensure it is written in "
            f"database/queries/ as indicated in database/SQL_QUERIES_GUIDE.md"
        )

    def reload(self):
        """Reloads all queries from disk."""
        self._queries.clear()
        self.load_all()


# Global singleton instance
sql_registry = SqlQueryRegistry()

