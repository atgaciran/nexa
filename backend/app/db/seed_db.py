"""Explicit local demo setup: python -m app.db.seed_db (never runs at startup)."""
import asyncio
import getpass
import os

from app.core.security import get_password_hash
from app.db.session import db
from app.db.sql_loader import sql_registry

DEMO_USERS = (
    ('Demo Admin', 'admin@nexa.com', 'ADMIN'),
    ('Demo Supervisor', 'teknik@nexa.com', 'TEKNIK_SORUMLU'),
    ('Demo Candidate', 'aday@nexa.com', 'ADAY'),
)


async def seed(connection, password: str) -> dict:
    """Caller owns the transaction; existing accounts/passwords are preserved."""
    if not 8 <= len(password.encode('utf-8')) <= 72:
        raise ValueError('Demo password must contain 8 to 72 UTF-8 bytes.')
    created = {'users': 0, 'applicants': 0, 'criteria': 0}
    admin_id = None
    for name, email, role in DEMO_USERS:
        user = await connection.fetchrow(sql_registry.get('get_user_by_email'), email)
        if user and user['role'] != role:
            raise ValueError(f'Existing demo email has a different role: {email}')
        if not user:
            user = await connection.fetchrow(
                sql_registry.get('create_user'), name, email, get_password_hash(password),
                role, None, None, None, None, None, None,
            )
            created['users'] += 1
        if role == 'ADMIN':
            admin_id = user['id']
        if role == 'ADAY':
            applicant = await connection.fetchrow(sql_registry.get('get_applicant_by_email'), email)
            if not applicant:
                await connection.fetchrow(sql_registry.get('insert_applicant'),
                    'Demo', 'Candidate', email, '5550000000', None, 'Backend Developer', 'YENI_BASVURU')
                created['applicants'] += 1
    criteria = await connection.fetch(sql_registry.get('list_criteria'))
    for title, category in (('Demo Technical', 'TEKNIK'), ('Demo Communication', 'ILETISIM')):
        if not any(item['title'] == title and item['category'] == category for item in criteria):
            await connection.fetchrow(sql_registry.get('insert_criteria'), title, category, 100, 'Demo criterion', admin_id)
            created['criteria'] += 1
    return created


async def main():
    password = os.getenv('NEXA_SEED_PASSWORD') or getpass.getpass('Password for NEW demo accounts: ')
    await db.connect()
    if not db.pool:
        raise RuntimeError('Database connection failed.')
    try:
        async with db.pool.acquire() as connection:
            async with connection.transaction():
                result = await seed(connection, password)
        print('Created:', result)
        print('Existing accounts and passwords were preserved.')
    finally:
        await db.disconnect()


if __name__ == '__main__':
    asyncio.run(main())
