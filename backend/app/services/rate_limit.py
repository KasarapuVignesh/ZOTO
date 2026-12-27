import time
from collections import defaultdict, deque
from threading import Lock


class SlidingWindowLimiter:
    """In-memory per-key limiter. Good enough for a single API instance.

    Move to Redis if the API is ever run with several replicas.
    """

    def __init__(self, window_seconds: int = 3600):
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, key: str, limit: int) -> bool:
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > self.window:
                hits.popleft()
            if len(hits) >= limit:
                return False
            hits.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


enquiry_limiter = SlidingWindowLimiter()
