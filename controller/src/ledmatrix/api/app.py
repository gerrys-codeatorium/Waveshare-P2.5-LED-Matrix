"""The API app: JSON endpoints and the live picture."""

import asyncio
import base64
import threading
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from ledmatrix.api.host import host_info
from ledmatrix.api.hub import FrameHub
from ledmatrix.config import Config, ModuleConfig, save_config
from ledmatrix.modules import build_modules
from ledmatrix.scheduler import Scheduler


class Power(BaseModel):
    on: bool


class Brightness(BaseModel):
    value: int = Field(ge=0, le=100)


class ModuleEntry(BaseModel):
    """One module as the web interface sends it."""

    index: int | None = None    # position in the list so far, None = new module
    type: str
    enabled: bool = True
    duration: float | None = Field(None, gt=0)     # None = the module decides
    options: dict[str, Any] = {}


def create_app(cfg: Config, scheduler: Scheduler, hub: FrameHub) -> FastAPI:
    """Build the API for the running display."""
    app = FastAPI(title="LED Matrix", docs_url="/api/docs", redoc_url=None,
                  openapi_url="/api/openapi.json")
    panels = hub.target
    changes = threading.Lock()      # one change at a time

    @app.get("/api/status")
    def status() -> dict:
        """Power, what is on screen right now, brightness and whether the panel
        service is connected."""
        return {**scheduler.status(), "brightness": cfg.hardware.brightness,
                "panel": panels.connected}

    @app.post("/api/power")
    def power(body: Power) -> dict:
        """Switch the display on or off and save it in the config.
        Off: nothing is drawn, the panels are dark."""
        with changes:
            if body.on:
                panels.power(True)
                scheduler.power(True)
            else:
                scheduler.power(False)
                panels.power(False)
            cfg.power = body.on
            save_config(cfg)
        return status()

    @app.put("/api/brightness")
    def brightness(body: Brightness) -> dict:
        """Change the brightness (0-100) and save it in the config."""
        with changes:
            cfg.hardware.brightness = body.value
            panels.brightness(body.value)
            save_config(cfg)
        return status()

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

    @app.put("/api/modules")
    def update_modules(body: list[ModuleEntry]) -> list[dict]:
        """Replace the whole module list: on/off, order, duration and options.
        Checked first, then saved in the config and played from the start."""
        with changes:
            entries, used = [], set()
            for item in body:
                entry = ModuleConfig.model_validate({
                    **item.options, "type": item.type,
                    "enabled": item.enabled, "duration": item.duration})
                # keep the entry from the file, so its comments stay with it
                if item.index is not None and 0 <= item.index < len(cfg.modules) \
                        and item.index not in used:
                    entry._node = cfg.modules[item.index]._node
                    used.add(item.index)
                entries.append(entry)

            new = cfg.model_copy(update={"modules": entries})
            try:
                playlist = build_modules(new)       # fails on unknown options or files
            except ValueError as error:
                raise HTTPException(422, str(error)) from None

            cfg.modules = entries
            save_config(cfg)
            scheduler.set_modules(playlist)
        return modules()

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
