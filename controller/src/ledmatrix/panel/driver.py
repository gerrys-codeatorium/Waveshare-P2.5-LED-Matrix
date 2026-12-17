"""The panel driver: a child process of the panel service that drives the panels.

It reads messages from its standard input. When the panel service switches the
panels off, it closes that input: the driver clears the panels and ends.
Started like this: python -m ledmatrix.panel.driver
"""

import signal
import sys

from PIL import Image

from ledmatrix.config import HardwareConfig
from ledmatrix.panel import protocol


def create_matrix(hw: HardwareConfig):
    """Start rpi-rgb-led-matrix with the hardware settings."""
    # Imported here, so the rest of the project also works without the library
    from rgbmatrix import RGBMatrix, RGBMatrixOptions

    options = RGBMatrixOptions()
    options.rows = hw.rows
    options.cols = hw.cols
    options.chain_length = hw.chain_length
    options.parallel = hw.parallel
    options.hardware_mapping = hw.hardware_mapping
    options.gpio_slowdown = hw.gpio_slowdown
    options.led_rgb_sequence = hw.rgb_sequence
    options.brightness = hw.brightness
    # After start the library gives up its root rights by itself. The driver only
    # reads its input, so it does not need access to any of your files.
    return RGBMatrix(options=options)


def main() -> None:
    # stop cleanly on "kill", so the panels are switched off
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    stream = sys.stdin.buffer

    first = protocol.read_message(stream)
    if first is None or first[0] != protocol.ON:
        sys.exit("The first message must switch the panels on")
    hw = HardwareConfig.model_validate_json(first[1])
    size = (hw.width, hw.height)
    frame_bytes = hw.width * hw.height * 3

    matrix = create_matrix(hw)
    canvas = matrix.CreateFrameCanvas()
    try:
        while (message := protocol.read_message(stream)) is not None:
            kind, payload = message
            if kind == protocol.FRAME and len(payload) == frame_bytes:
                canvas.SetImage(Image.frombytes("RGB", size, payload))
                canvas = matrix.SwapOnVSync(canvas)
            elif kind == protocol.BRIGHTNESS and payload:
                matrix.brightness = min(payload[0], 100)
    finally:
        matrix.Clear()


if __name__ == "__main__":
    main()
