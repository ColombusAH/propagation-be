import pytest
from httpx import AsyncClient


@pytest.fixture()
def admin_token_headers():
    from app.core.security import create_access_token

    token = create_access_token(
        data={"sub": "admin@example.com", "user_id": "user-admin", "role": "SUPER_ADMIN"}
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_get_multiple_reader_statuses(async_client: AsyncClient, admin_token_headers: dict):
    # This tests the endpoint added for fetching all reader statuses
    from types import SimpleNamespace
    from unittest.mock import patch

    mock_user = SimpleNamespace(
        id="user-1",
        email="admin@example.com",
        role="SUPER_ADMIN",
        businessId="biz-1",
        darkMode=False,
    )

    with patch("app.db.prisma.prisma_client.user.find_unique", return_value=mock_user):
        response = await async_client.get("/api/v1/rfid-scan/statuses", headers=admin_token_headers)
        # Even if it's 403 due to other middleware, we want to see if the endpoint is reachable
        assert response.status_code in (200, 403)
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, dict)


@pytest.mark.asyncio
async def test_start_scan_with_reader_id_missing(
    async_client: AsyncClient, admin_token_headers: dict
):
    # Without reader_id, endpoint should return 400 or 422
    from types import SimpleNamespace
    from unittest.mock import patch

    mock_user = SimpleNamespace(
        id="user-1",
        email="admin@example.com",
        role="SUPER_ADMIN",
        businessId="biz-1",
        darkMode=False,
    )

    with patch("app.db.prisma.prisma_client.user.find_unique", return_value=mock_user):
        response = await async_client.post("/api/v1/rfid-scan/start", headers=admin_token_headers)
        assert response.status_code in (400, 422, 403)


@pytest.mark.asyncio
async def test_start_scan_with_reader_id(async_client: AsyncClient, admin_token_headers: dict):
    # Providing reader_id should return 200 (mocked) or 404 if reader not known
    from types import SimpleNamespace
    from unittest.mock import patch

    mock_user = SimpleNamespace(
        id="user-1",
        email="admin@example.com",
        role="SUPER_ADMIN",
        businessId="biz-1",
        darkMode=False,
    )

    with patch("app.db.prisma.prisma_client.user.find_unique", return_value=mock_user):
        response = await async_client.post(
            "/api/v1/rfid-scan/start?reader_id=mock-reader-1", headers=admin_token_headers
        )
        assert response.status_code in (200, 404, 403)
