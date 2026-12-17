"""Keeps the latest frame for the live picture and passes every frame on."""

import threading

from PIL import Image

from ledmatrix.renderer import Renderer


class FrameHub:
    """Sits in front of the panels: every frame goes on to them, and while someone
    watches the live picture, a copy stays here."""

    def __init__(self, width: int, height: int, target: Renderer | None = None) -> None:
        self.width = width
        self.height = height
        self.target = target            # the panels
        self.watchers = 0               # open live pictures, copies only when > 0
        self._lock = threading.Lock()
        self._frame = bytes(width * height * 3)
        self._frame_id = 0

    def show(self, image: Image.Image) -> None:
        if self.target is not None:
            self.target.show(image)
        if self.watchers:
            self._store(image.convert("RGB").tobytes())

    def clear(self) -> None:
        if self.target is not None:
            self.target.clear()
        self._store(bytes(self.width * self.height * 3))

    def latest(self) -> tuple[int, bytes]:
        """Number and raw RGB bytes of the newest frame."""
        with self._lock:
            return self._frame_id, self._frame

    def _store(self, data: bytes) -> None:
        with self._lock:
            self._frame = data
            self._frame_id += 1
