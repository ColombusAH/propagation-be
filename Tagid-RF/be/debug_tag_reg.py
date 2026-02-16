from fastapi.testclient import TestClient
from unittest.mock import MagicMock, AsyncMock
from app.main import app
from app.db.dependencies import get_db
from tests.mock_utils import MockModel

client = TestClient(app)

mock_db = MagicMock()

tags = [MockModel(id="t1", epc="E1", status="UNREGISTERED", productId=None, isPaid=False)]
mock_db.rfidtag.find_many = AsyncMock(return_value=tags)

app.dependency_overrides[get_db] = lambda: mock_db

resp = client.get('/api/v1/tags/unregistered')
print('STATUS', resp.status_code)
try:
    print('JSON', resp.json())
except Exception as e:
    print('JSON parse error:', e)
    print(resp.text)
