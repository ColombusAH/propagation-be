"""
Utilities for mocking database models in tests.

This `MockModel` provides sensible default values for common attributes
so tests that inspect fields like `darkMode`, `isPaid`, or list fields
don't fail due to missing attributes.
"""

from typing import Any


class MockModel:
    """A lightweight mock object for DB models used in tests.

    - Attributes passed via kwargs are set on the instance.
    - Missing attributes return sensible defaults instead of `None`.
    """

    _bool_defaults = {"isPaid", "isActive", "darkMode", "receiveTheftAlerts"}
    _list_like_names = {
        "tags",
        "products",
        "preferences",
        "channels",
        "readers",
        "stores",
        "notifications",
        "items",
    }

    def __init__(self, **kwargs):
        for key, value in kwargs.items():
            setattr(self, key, value)

    def __getattr__(self, name: str) -> Any:
        # Provide booleans defaults for commonly tested flags
        if name in self._bool_defaults:
            return False

        # Provide empty lists for plural / collection attributes
        if name in self._list_like_names or name.endswith("s"):
            return []

        # Common string/identifiers: return empty string instead of None
        if name in {"epc", "email", "name", "productDescription", "sku", "slug"}:
            return ""

        # Numeric defaults
        if name in {"price", "rssi", "itemCount"}:
            return 0

        # Fallback to None for unknown attributes (tests may set these explicitly)
        return None

    def __repr__(self) -> str:  # pragma: no cover - debugging helper
        return f"<MockModel {self.__dict__}>"
