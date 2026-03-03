"""One-time bootstrap: create a tenant and an admin user. Run from backend dir:
  cd backend && python -m scripts.seed_tenant_and_user
"""
import asyncio
import os
import sys

# Ensure backend root is on path and cwd so .env is found
_backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, _backend_root)
os.chdir(_backend_root)

from app.core.security import hash_password  # noqa: E402
from app.infrastructure.database.context import set_request_tenant_id  # noqa: E402
from app.infrastructure.database.session import async_session_maker, init_db  # noqa: E402
from app.infrastructure.database.models.tenant_model import TenantModel  # noqa: E402
from app.infrastructure.database.models.user_model import UserModel  # noqa: E402
from sqlalchemy import select  # noqa: E402


async def main() -> None:
    await init_db()
    slug = os.environ.get("SEED_TENANT_SLUG", "default")
    name = os.environ.get("SEED_TENANT_NAME", "Default Tenant")
    email = os.environ.get("SEED_USER_EMAIL", "admin@example.com")
    password = os.environ.get("SEED_USER_PASSWORD", "changeme123")

    async with async_session_maker() as session:
        r = await session.execute(select(TenantModel).where(TenantModel.slug == slug))
        existing = r.scalars().one_or_none()
        if existing:
            print(f"Tenant slug '{slug}' already exists. Skipping.")
            return
        tenant = TenantModel(name=name, slug=slug)
        session.add(tenant)
        await session.flush()
        await set_request_tenant_id(session, tenant.id)
        user = UserModel(
            tenant_id=tenant.id,
            email=email,
            hashed_password=hash_password(password),
            full_name="Admin",
            is_superuser=True,
        )
        session.add(user)
        await session.commit()
        print(f"Created tenant: {slug} ({tenant.id})")
        print(f"Created user: {email} ({user.id})")
        print("You can login with POST /api/v1/auth/login with tenant_slug=%s" % slug)


if __name__ == "__main__":
    asyncio.run(main())
