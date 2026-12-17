"""Controller side: send frames and commands to the panel service."""

import socket
import threading
import time

from PIL import Image

from ledmatrix.config import HardwareConfig
from ledmatrix.panel import protocol


class PanelClient:
    """Shows frames on the panels via the panel service.

    If the service is not running (e.g. on a PC without panels), everything else
    keeps working. The client tries again every few seconds.
    """

    RETRY = 3.0     # seconds between connection attempts

    def __init__(self, hw: HardwareConfig, path: str) -> None:
        self.width = hw.width
        self.height = hw.height
        self.on = True
        self._hw = hw
        self._path = path
        self._socket: socket.socket | None = None
        self._next_try = 0.0
        self._lock = threading.Lock()   # frames and commands come from different threads

    @property
    def connected(self) -> bool:
        return self._socket is not None

    def show(self, image: Image.Image) -> None:
        """Display one frame."""
        if self.on:
            self._send(protocol.FRAME, image.convert("RGB").tobytes())

    def clear(self) -> None:
        """Turn all pixels off."""
        self.show(Image.new("RGB", (self.width, self.height)))

    def power(self, on: bool) -> None:
        """Switch the panels on or off."""
        self.on = on
        if on:
            self._send(protocol.ON, self._hw.model_dump_json().encode())
        else:
            self._send(protocol.OFF)

    def brightness(self, value: int) -> None:
        """Change the brightness, 0-100."""
        self._send(protocol.BRIGHTNESS, bytes([max(0, min(value, 100))]))

    def _send(self, kind: bytes, payload: bytes = b"") -> None:
        with self._lock:
            if not self._connect():
                return
            try:
                self._socket.sendall(protocol.pack(kind, payload))
            except OSError:
                self._disconnect()

    def _connect(self) -> bool:
        """Connect if not yet connected. False if the service cannot be reached."""
        if self._socket is not None:
            return True
        if not hasattr(socket, "AF_UNIX") or time.monotonic() < self._next_try:
            return False
        sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        sock.settimeout(2)          # never block the display for long
        try:
            sock.connect(self._path)
            # a new connection always starts with the current state
            if self.on:
                sock.sendall(protocol.pack(protocol.ON, self._hw.model_dump_json().encode()))
        except OSError:
            sock.close()
            self._next_try = time.monotonic() + self.RETRY
            return False
        self._socket = sock
        return True

    def _disconnect(self) -> None:
        if self._socket is not None:
            self._socket.close()
        self._socket = None
        self._next_try = time.monotonic() + self.RETRY
