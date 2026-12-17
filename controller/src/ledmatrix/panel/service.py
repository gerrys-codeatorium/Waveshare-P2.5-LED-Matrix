"""The panel service: the only part of the project that runs as root.

It has no network access, only a socket file on this computer. It understands
four messages: on, off, brightness and frame (see protocol.py). For "on" it
starts the driver as its own process, for "off" it ends it again.

Start: sudo ledmatrix-panel  (see ledmatrix-panel --help)
"""

import argparse
import grp
import os
import socket
import subprocess
import sys
from pathlib import Path

from ledmatrix.panel import protocol

DEFAULT_SOCKET = "/run/ledmatrix/panel.sock"


class Driver:
    """The driver process: running while the panels are on."""

    def __init__(self) -> None:
        self._process: subprocess.Popen | None = None
        self._settings = b""

    def on(self, settings: bytes) -> None:
        """Start the driver. Already running with the same settings: nothing to do."""
        if self.running and settings == self._settings:
            return
        self.off()
        self._settings = settings
        self._process = subprocess.Popen(
            [sys.executable, "-m", "ledmatrix.panel.driver"], stdin=subprocess.PIPE)
        self.send(protocol.ON, settings)

    def off(self) -> None:
        """End the driver: it clears the panels when its input closes."""
        if self._process is None:
            return
        try:
            self._process.stdin.close()
            self._process.wait(timeout=3)
        except (OSError, subprocess.TimeoutExpired):
            self._process.kill()
            self._process.wait()
        self._process = None

    @property
    def running(self) -> bool:
        return self._process is not None and self._process.poll() is None

    def send(self, kind: bytes, payload: bytes = b"") -> None:
        if not self.running:
            return
        try:
            self._process.stdin.write(protocol.pack(kind, payload))
            self._process.stdin.flush()
        except OSError:
            self.off()      # the driver has ended, e.g. after an error


def handle(connection: socket.socket, driver: Driver) -> None:
    """Carry out the messages of one controller until it disconnects."""
    with connection, connection.makefile("rb") as stream:
        while (message := protocol.read_message(stream)) is not None:
            kind, payload = message
            if kind == protocol.ON:
                driver.on(payload)
            elif kind == protocol.OFF:
                driver.off()
            else:
                driver.send(kind, payload)  # brightness and frames go straight on


def open_socket(path: Path, group: str | None) -> socket.socket:
    """Create the socket file. Only root and the given group may use it."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.unlink(missing_ok=True)                    # left over from the last run
    server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    server.bind(str(path))
    if group:
        os.chown(path, -1, grp.getgrnam(group).gr_gid)
    os.chmod(path, 0o660)
    server.listen(1)
    return server


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="ledmatrix-panel",
        description="Drives the LED panels. Needs root, has no network access.")
    parser.add_argument("--socket", default=DEFAULT_SOCKET,
                        help=f"socket file for the controller (default: {DEFAULT_SOCKET})")
    parser.add_argument("--group", default=None,
                        help="group that may use the socket, i.e. the group of the "
                             "controller's user (default: your group when started with sudo)")
    args = parser.parse_args()

    if os.geteuid() != 0:
        print("Warning: not started as root, the panels may flicker or not start")
    group = args.group
    if group is None and os.environ.get("SUDO_GID"):
        group = grp.getgrgid(int(os.environ["SUDO_GID"])).gr_name

    path = Path(args.socket)
    server = open_socket(path, group)
    print(f"Panel service ready on {path}" + (f" (group {group})" if group else ""))

    driver = Driver()
    try:
        while True:
            connection, _ = server.accept()
            try:
                handle(connection, driver)
            except (OSError, ValueError) as error:
                print(f"Connection ended: {error}")
            finally:
                driver.off()        # no controller, no picture
    except KeyboardInterrupt:
        pass
    finally:
        driver.off()
        server.close()
        path.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
