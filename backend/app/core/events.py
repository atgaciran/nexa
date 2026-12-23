import asyncio
import json
import time
from typing import AsyncGenerator, Set
from fastapi import Request


class EventHub:
    """Lightweight in-memory Server-Sent Events (SSE) broadcaster for live UI sync."""

    def __init__(self) -> None:
        self._subscribers: Set[asyncio.Queue[str]] = set()

    def publish(self, topic: str = "all") -> None:
        if not self._subscribers:
            return
        payload = json.dumps({"type": "refresh", "topic": topic, "ts": int(time.time() * 1000)})
        for queue in list(self._subscribers):
            if queue.full():
                try:
                    queue.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                queue.put_nowait(payload)
            except asyncio.QueueFull:
                pass

    async def subscribe(self, request: Request) -> AsyncGenerator[str, None]:
        queue: asyncio.Queue[str] = asyncio.Queue(maxsize=32)
        self._subscribers.add(queue)
        try:
            yield "event: connected\ndata: {\"status\":\"ok\"}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    payload = await asyncio.wait_for(queue.get(), timeout=20.0)
                    yield f"event: refresh\ndata: {payload}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            self._subscribers.discard(queue)


event_hub = EventHub()
