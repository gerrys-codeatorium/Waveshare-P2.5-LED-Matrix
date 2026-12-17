"""Play modules one after another."""

import threading
import time

from ledmatrix.modules.base import Module
from ledmatrix.renderer import Renderer


class Scheduler:
    """Shows each module for its duration, then switches to the next.

    While the display is off or no module is enabled, nothing is drawn and the
    loop sleeps until something changes, so it costs no CPU time.
    """

    def __init__(self, renderer: Renderer, modules: list[Module],
                 fps: int = 30) -> None:
        self.renderer = renderer
        self.modules = modules
        self.frame_time = 1 / fps
        self.on = True
        # what is on screen right now, read by the API
        self.index = 0
        self.started = time.monotonic()
        self.fps = 0.0
        self._wake = threading.Event()      # set when power or modules change
        self._lock = threading.Lock()
        self._new_modules: list[Module] | None = None

    def power(self, on: bool) -> None:
        """Switch the display on or off."""
        self.on = on
        self._wake.set()

    def set_modules(self, modules: list[Module]) -> None:
        """Replace the module list. Playback starts again with the first module."""
        with self._lock:
            self._new_modules = modules
        self._wake.set()

    def status(self) -> dict:
        """Power, the module on screen, how long it has been running and the real frame rate."""
        modules, index = self.modules, self.index
        if not self.on or not modules:
            return {"power": self.on, "module": None, "config_index": None,
                    "elapsed": 0.0, "remaining": 0.0, "duration": 0.0, "fps": 0.0}
        module = modules[index % len(modules)]
        elapsed = time.monotonic() - self.started
        return {
            "power": self.on,
            "module": module.name,
            "config_index": module.config_index,
            "elapsed": round(elapsed, 1),
            "remaining": round(max(0.0, module.duration - elapsed), 1),
            "duration": round(module.duration, 1),
            "fps": round(self.fps, 1),
        }

    def run(self) -> None:
        """Loop forever (stop with Ctrl+C)."""
        while True:
            self._take_new_modules()
            if not self.on or not self.modules:
                self.renderer.clear()
                self.fps = 0.0
                self._wake.wait()           # sleep until power or modules change
                self._wake.clear()
                continue

            self._wake.clear()
            module = self.modules[self.index]
            module.start()
            self.started = start = time.monotonic()
            last = start

            while (t := time.monotonic() - start) < module.duration:
                if self._wake.is_set():
                    break                   # switched off or new modules
                frame_start = time.monotonic()
                self.renderer.show(module.render(t))
                # wait for the rest of the frame, so we get a steady frame rate
                rest = self.frame_time - (time.monotonic() - frame_start)
                if rest > 0:
                    time.sleep(rest)
                # real frame rate, smoothed so the number does not jump around
                now = time.monotonic()
                self.fps = 0.9 * self.fps + 0.1 / max(now - last, 1e-6)
                last = now
            else:                           # module finished (not stopped by break)
                self.index = (self.index + 1) % len(self.modules)

    def _take_new_modules(self) -> None:
        with self._lock:
            if self._new_modules is not None:
                self.modules = self._new_modules
                self.index = 0
                self._new_modules = None
