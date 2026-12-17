"""Load, validate and save the configuration file."""

import os
import threading
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, PrivateAttr, model_validator
from ruamel.yaml import YAML
from ruamel.yaml.comments import CommentedMap, CommentedSeq

# Round-trip mode: keeps comments, order and quotes when the file is saved again
_yaml = YAML()
_yaml.indent(mapping=2, sequence=4, offset=2)
_yaml.preserve_quotes = True
_yaml.width = 4096                      # never wrap long lines
_save_lock = threading.Lock()           # saves may come from several web requests


class HardwareConfig(BaseModel):
    """Panel and wiring settings, passed on to rpi-rgb-led-matrix."""

    rows: int = Field(32, gt=0)
    cols: int = Field(32, gt=0)
    chain_length: int = Field(1, ge=1)
    parallel: int = Field(1, ge=1, le=3)
    hardware_mapping: str = "regular"
    gpio_slowdown: int = Field(1, ge=0)
    rgb_sequence: Literal["RGB", "RBG", "GRB", "GBR", "BRG", "BGR"] = "RGB"
    brightness: int = Field(100, ge=0, le=100)

    @property
    def width(self) -> int:
        """Total width in pixels."""
        return self.cols * self.chain_length

    @property
    def height(self) -> int:
        """Total height in pixels."""
        return self.rows * self.parallel


class ModuleConfig(BaseModel):
    """One entry in the module list. Extra keys are passed to the module."""

    model_config = ConfigDict(extra="allow")

    type: str
    enabled: bool = True
    duration: float | None = Field(None, gt=0)

    # this entry in the YAML file, so its comments stay with it when the list is reordered
    _node: CommentedMap | None = PrivateAttr(None)


class PanelConfig(BaseModel):
    """Connection to the panel service (ledmatrix-panel)."""

    socket: str = "/run/ledmatrix/panel.sock"  # same path as --socket of the service


class ApiConfig(BaseModel):
    """HTTP API for the web interface. Always runs."""

    host: str = "0.0.0.0"      # 0.0.0.0 = reachable in your home network
    port: int = Field(8080, ge=1, le=65535)
    stream: bool = True        # live picture, false = switched off
        # HTTPS: both paths set = HTTPS, both empty = HTTP
    tls_cert: str | None = None
    tls_key: str | None = None

    @model_validator(mode="after")
    def _both_or_none(self) -> "ApiConfig":
        if bool(self.tls_cert) != bool(self.tls_key):
            raise ValueError("HTTPS needs both tls_cert and tls_key")
        return self


class Config(BaseModel):
    """The whole configuration."""

    hardware: HardwareConfig = HardwareConfig()
    panel: PanelConfig = PanelConfig()
    api: ApiConfig = ApiConfig()
    power: bool = True                 # display on or off, kept across restarts
    fps: int = Field(30, ge=1, le=120)
    modules: list[ModuleConfig] = []
    language: str = "en"

    # where the config was loaded from and the YAML document with its comments
    _path: Path | None = PrivateAttr(None)
    _doc: CommentedMap | None = PrivateAttr(None)


def load_config(path: Path | str = "config/config.yaml") -> Config:
    """Read a YAML file and return a validated Config."""
    path = Path(path)
    with open(path, encoding="utf-8") as f:
        doc = _yaml.load(f)
    if not isinstance(doc, CommentedMap):
        doc = CommentedMap()            # empty file

    cfg = Config.model_validate(_plain(doc))
    cfg._path = path
    cfg._doc = doc
    nodes = doc.get("modules")
    if isinstance(nodes, CommentedSeq):
        for module, node in zip(cfg.modules, nodes):
            module._node = node
    return cfg


def save_config(cfg: Config, path: Path | str | None = None) -> None:
    """Write the config back to its YAML file. Comments and order stay as they are,
    only changed values are replaced. New keys are only written if they differ
    from the default value."""
    path = Path(path) if path else cfg._path
    if path is None:
        raise ValueError("No path: the config was not loaded from a file")

    with _save_lock:
        doc = cfg._doc if cfg._doc is not None else CommentedMap()
        data = cfg.model_dump(mode="json")
        defaults = Config().model_dump(mode="json")
        modules = data.pop("modules")
        defaults.pop("modules")

        _merge(doc, data, defaults, prune=False)
        _merge_modules(doc, cfg.modules, modules)

        # write to a temporary file first, so a crash never leaves half a config
        tmp = path.with_name(path.name + ".tmp")
        with open(tmp, "w", encoding="utf-8", newline="\n") as f:
            _yaml.dump(doc, f)
        os.replace(tmp, path)
        cfg._path = path
        cfg._doc = doc


_MISSING = object()


def _plain(node: Any) -> Any:
    """Turn the YAML document into plain dicts, lists and values for validation."""
    if isinstance(node, dict):
        return {str(key): _plain(value) for key, value in node.items()}
    if isinstance(node, list):
        return [_plain(value) for value in node]
    if isinstance(node, str):
        return str(node)
    if isinstance(node, bool):
        return bool(node)
    if isinstance(node, int):
        return int(node)
    if isinstance(node, float):
        return float(node)
    return node


def _merge(node: CommentedMap, data: dict, defaults: dict, prune: bool) -> None:
    """Write the values from data into the YAML map node.

    A key is written if it is already in the file or differs from its default.
    prune=True also removes keys that are no longer in data (module options).
    """
    for key, value in data.items():
        default = defaults.get(key, _MISSING)
        old = node.get(key, _MISSING)
        if isinstance(value, float) and value.is_integer():
            value = int(value)          # write 3, not 3.0

        if isinstance(value, dict):
            child = old if isinstance(old, CommentedMap) else CommentedMap()
            _merge(child, value, default if isinstance(default, dict) else {}, prune)
            if old is not _MISSING or len(child):
                node[key] = child
        elif value is None and default is None:
            node.pop(key, None)         # e.g. duration back to automatic
        elif old is _MISSING:
            if value != default:
                node[key] = value
        elif isinstance(old, CommentedSeq) and isinstance(value, list):
            if list(old) != value:
                old[:] = value          # keeps the style, e.g. [0, 150, 255]
        elif old != value:
            node[key] = value           # the comment behind the key stays

    if prune:
        for key in [k for k in node if k not in data]:
            del node[key]


def _merge_modules(doc: CommentedMap, modules: list[ModuleConfig], data: list[dict]) -> None:
    """Rebuild the module list from the modules in their current order.
    Each module keeps its own YAML entry, so comments move along with it."""
    if not modules and "modules" not in doc:
        return
    defaults = {"enabled": True, "duration": None}
    items = []
    for module, values in zip(modules, data):
        node = module._node if module._node is not None else CommentedMap()
        _merge(node, values, defaults, prune=True)
        module._node = node
        items.append(node)

    seq = doc.get("modules")
    if isinstance(seq, CommentedSeq):
        seq[:] = items
    else:
        doc["modules"] = CommentedSeq(items)
