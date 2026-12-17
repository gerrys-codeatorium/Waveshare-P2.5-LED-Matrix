"""Start the API next to the display."""

import threading

import uvicorn

from ledmatrix.api.app import create_app
from ledmatrix.api.hub import FrameHub
from ledmatrix.config import Config
from ledmatrix.scheduler import Scheduler


def start_api(cfg: Config, scheduler: Scheduler, hub: FrameHub, port: int) -> None:
    """Run the API in a background thread."""
    app = create_app(cfg, scheduler, hub)
    server = uvicorn.Server(uvicorn.Config(app, host=cfg.api.host, port=port, log_level="warning"))
    threading.Thread(target=server.run, daemon=True).start()
    print(f"API on http://localhost:{port}/api  (docs: /api/docs, stop with Ctrl+C)")
