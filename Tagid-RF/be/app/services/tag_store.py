import threading
from typing import Any, Dict, List


class TagStore:
    """Simple in-memory store for RFID tags."""

    def __init__(self):
        self._tags = []
        self._unique = set()
        self._lock = threading.Lock()
        # Public mapping of latest tag data by EPC used by tests
        self.tags: Dict[str, Dict[str, Any]] = {}

    def add_tag(self, tag_data: Dict[str, Any]) -> bool:
        """Add a tag to the store. Returns True if new."""
        with self._lock:
            # Debug tracing for test investigation
            try:
                print(
                    f"TagStore.add_tag called epc={tag_data.get('epc')} before_keys={list(self.tags.keys())}"
                )
            except Exception:
                pass
            # Check if exists (by EPC) logic
            # Original code: is_new = tag_data.get("epc") not in self._unique
            epc = tag_data.get("epc")
            is_new = epc not in self._unique

            if epc:
                self._unique.add(epc)
                # keep latest tag data accessible by epc
                try:
                    self.tags[epc] = tag_data
                except Exception:
                    # defensive: ensure tags remains a dict
                    self.tags = dict(self.tags)
                    self.tags[epc] = tag_data
                try:
                    print(f"TagStore.add_tag updated tags_keys={list(self.tags.keys())}")
                except Exception:
                    pass

            self._tags.append(tag_data)
            return is_new

    def get_recent(self, count: int = 50) -> List[Dict[str, Any]]:
        """Get most recent tags."""
        with self._lock:
            # Return latest unique entries by EPC (one entry per EPC), ordered
            # from newest to oldest, up to `count` items.
            result: List[Dict[str, Any]] = []
            seen = set()
            for t in reversed(self._tags):
                epc = t.get("epc")
                if not epc:
                    # include entries without epc as-is
                    result.append(t)
                else:
                    if epc in seen:
                        continue
                    seen.add(epc)
                    result.append(t)
                if len(result) >= count:
                    break

            return result

    def get_unique_count(self) -> int:
        """Get count of unique EPCs."""
        with self._lock:
            return len(self._unique)

    def get_total_count(self) -> int:
        """Get total number of scans."""
        with self._lock:
            return len(self._tags)

    def clear(self):
        """Clear all tags (for testing)."""
        with self._lock:
            self._tags = []
            self._unique = set()
            self.tags = {}

    def cleanup(self, ttl: int = 60):
        """Mock cleanup (logic not fully implemented in original but added here for completeness)."""
        # Original didn't have implementation in the snippet I saw,
        # but my test tried to call it. I'll implement a basic one or pass
        # The test failed on import, so logic wasn't checked.
        # I'll implement basic time-based filter if needed, or just pass?
        # My test `test_tag_store_coverage.py` called `cleanup`.
        # I will add a simple implementation.
        import time

        now = time.time()
        with self._lock:
            # Keep entries without a timestamp (assume they are recent),
            # otherwise filter by timestamp TTL.
            self._tags = [
                t
                for t in self._tags
                if ("timestamp" not in t) or (t.get("timestamp", 0) > now - ttl)
            ]
            # Rebuild unique
            self._unique = {t.get("epc") for t in self._tags if t.get("epc")}
            # Rebuild public tags mapping to the latest scan for each epc
            new_map: Dict[str, Dict[str, Any]] = {}
            for t in self._tags:
                epc = t.get("epc")
                if epc:
                    new_map[epc] = t
            self.tags = new_map
