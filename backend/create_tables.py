import asyncio
import sys
sys.path.insert(0, ".")

from app.db.database import engine, Base
from app.models import request, alert  # noqa: F401


async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Tables created successfully on Neon DB.")
    await engine.dispose()


asyncio.run(main())
