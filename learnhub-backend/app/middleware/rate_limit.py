import time
from collections import defaultdict, deque
from typing import Deque

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


class AuthRateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding-window rate limiter for authentication endpoints."""

    def __init__(self, app, max_requests: int = 30, window_seconds: int = 60):
        super().__init__(app)
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, Deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        self._hits.clear()

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if request.method == "POST" and "/auth/" in path and path.endswith(
            ("/login", "/superadmin/login", "/admin/login", "/student/login", "/forgot-password", "/reset-password")
        ):
            client_ip = request.client.host if request.client else "unknown"
            key = f"{client_ip}:{path}"
            now = time.monotonic()
            bucket = self._hits[key]
            cutoff = now - self.window_seconds
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many authentication requests. Please try again later."},
                )
            bucket.append(now)
        return await call_next(request)
