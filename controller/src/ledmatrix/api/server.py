"""Start the API next to the display."""

import threading

import uvicorn

from ledmatrix.api.app import create_app
from ledmatrix.api.hub import FrameHub
from ledmatrix.config import Config
from ledmatrix.scheduler import Scheduler


def start_api(cfg: Config, scheduler: Scheduler, hub: FrameHub, port: int) -> None:
    """Run the API in a background thread, with HTTPS if a certificate is configured."""
    app = create_app(cfg, scheduler, hub)
    server = uvicorn.Server(uvicorn.Config(
        app, host=cfg.api.host, port=port, log_level="warning",
        ssl_certfile=cfg.api.tls_cert, ssl_keyfile=cfg.api.tls_key))
    threading.Thread(target=server.run, daemon=True).start()
    scheme = "https" if cfg.api.tls_cert else "http"
    print(f"API on {scheme}://localhost:{port}/api  (docs: /api/docs, stop with Ctrl+C)")
