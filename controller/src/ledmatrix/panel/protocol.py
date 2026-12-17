"""The small message format between controller, panel service and driver.

Every message is: 1 byte type, 4 bytes payload length, then the payload.
"""

import struct
from typing import BinaryIO

ON = b"N"           # switch the panels on, payload: hardware settings as JSON
OFF = b"O"          # switch the panels off, no payload
BRIGHTNESS = b"B"   # payload: one byte, 0-100
FRAME = b"F"        # payload: raw RGB bytes, width x height x 3

KINDS = (ON, OFF, BRIGHTNESS, FRAME)
MAX_PAYLOAD = 4 * 1024 * 1024       # more than any frame needs, protects against garbage
_HEADER = struct.Struct("!cI")


def pack(kind: bytes, payload: bytes = b"") -> bytes:
    """One message, ready to send."""
    return _HEADER.pack(kind, len(payload)) + payload


def read_message(stream: BinaryIO) -> tuple[bytes, bytes] | None:
    """Read the next message. None when the other side has closed the connection."""
    header = _read_exact(stream, _HEADER.size)
    if header is None:
        return None
    kind, length = _HEADER.unpack(header)
    if kind not in KINDS or length > MAX_PAYLOAD:
        raise ValueError(f"Invalid message: type {kind!r}, {length} bytes")
    payload = _read_exact(stream, length) if length else b""
    if payload is None:
        return None
    return kind, payload


def _read_exact(stream: BinaryIO, size: int) -> bytes | None:
    data = stream.read(size)
    if len(data) < size:
        return None     # connection closed
    return data
