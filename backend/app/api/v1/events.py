from typing import Any, Dict

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse

from app.api.deps import get_current_user
from app.core.events import event_hub

router = APIRouter()


@router.get("/stream")
async def stream_events(
    request: Request,
    _: Dict[str, Any] = Depends(get_current_user),
) -> StreamingResponse:
    """Server-Sent Events stream that notifies active clients whenever data changes."""
    return StreamingResponse(
        event_hub.subscribe(request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
