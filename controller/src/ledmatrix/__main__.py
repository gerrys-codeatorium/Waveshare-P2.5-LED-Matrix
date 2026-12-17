"""Entry point: python -m ledmatrix [config file]"""

import argparse

from ledmatrix.api.hub import FrameHub
from ledmatrix.api.server import start_api
from ledmatrix.config import load_config
from ledmatrix.modules import create_module
from ledmatrix.panel.client import PanelClient
from ledmatrix.scheduler import Scheduler


def main() -> None:
    parser = argparse.ArgumentParser(prog="ledmatrix")
    parser.add_argument("config", nargs="?", default="config/config.yaml",
                        help="path to the config file")
    parser.add_argument("--port", type=int, default=None,
                        help="port for the API (default: from the config, 8080)")
    args = parser.parse_args()

    cfg = load_config(args.config)
    hw = cfg.hardware
    modules = [create_module(m, hw.width, hw.height, cfg.language, index=i)
               for i, m in enumerate(cfg.modules) if m.enabled]

    # the panels via the panel service; without it everything else still runs
    panels = PanelClient(hw, cfg.panel.socket)
    hub = FrameHub(hw.width, hw.height, target=panels)
    scheduler = Scheduler(hub, modules, fps=cfg.fps)
    start_api(cfg, scheduler, hub, args.port or cfg.api.port)

    try:
        scheduler.run()
    except KeyboardInterrupt:
        hub.clear()


if __name__ == "__main__":
    main()
