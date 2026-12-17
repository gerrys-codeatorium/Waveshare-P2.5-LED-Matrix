"""The API app: JSON endpoints and the live picture."""

import asyncio
import base64

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse

from ledmatrix.api.host import host_info
from ledmatrix.api.hub import FrameHub
from ledmatrix.config import Config
from ledmatrix.scheduler import Scheduler


def create_app(cfg: Config, scheduler: Scheduler, hub: FrameHub) -> FastAPI:
    """Build the API for the running display."""
    app = FastAPI(title="LED Matrix", docs_url="/api/docs", redoc_url=None,
                  openapi_url="/api/openapi.json")

    @app.get("/api/status")
    def status() -> dict:
        """What is on screen right now, and whether the panel service is connected."""
        return {**scheduler.status(), "panel": hub.target.connected}

    @app.get("/api/config")
    def config() -> dict:
        """Hardware and general settings."""
        hw = cfg.hardware
        return {
            "hardware": {**hw.model_dump(), "width": hw.width, "height": hw.height},
            "fps": cfg.fps,
            "language": cfg.language,
            "stream": cfg.api.stream,
        }

    @app.get("/api/modules")
    def modules() -> list[dict]:
        """All modules from config.yaml, also the switched off ones."""
        return [
            {
                "index": i,
                "type": m.type,
                "enabled": m.enabled,
                "duration": m.duration,
                "options": m.model_extra or {},
            }
            for i, m in enumerate(cfg.modules)
        ]

    @app.get("/api/host")
    def host() -> dict:
        """The computer the matrix runs on: model, CPU, temperature, memory, disk, uptime."""
        return host_info()

    @app.get("/api/stream")
    async def stream() -> StreamingResponse:
        """Live picture as Server-Sent Events: one message per new frame.
        Can be switched off in the config (api: stream: false)."""
        if not cfg.api.stream:
            raise HTTPException(404, "The live picture is switched off in the config")
        size = f"{hub.width}x{hub.height}:"

        async def events():
            hub.watchers += 1
            try:
                last = -1
                while True:
                    frame_id, frame = hub.latest()
                    if frame_id != last:
                        last = frame_id
                        yield f"data: {size}{base64.b64encode(frame).decode()}\n\n"
                    await asyncio.sleep(1 / cfg.fps)
            finally:
                hub.watchers -= 1

        return StreamingResponse(events(), media_type="text/event-stream",
                                 headers={"Cache-Control": "no-cache"})

    return app
