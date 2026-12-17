"""What the display loop draws on."""

from typing import Protocol

from PIL import Image


class Renderer(Protocol):
    """Anything that can show frames: the panels (via the panel service) or the web hub."""

    width: int
    height: int

    def show(self, image: Image.Image) -> None: ...
    def clear(self) -> None: ...
