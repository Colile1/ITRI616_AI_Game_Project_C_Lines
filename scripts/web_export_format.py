"""web_export_format.py
Purpose: Convert a trained PyTorch snapshot into the compact int8 file the
         browser app loads. Batch-norm is folded into the convolutions and each
         output channel gets its own scale, so a 3.4 MB snapshot becomes ~0.85 MB.
Author:  Colile
"""

from __future__ import annotations

import json
import struct
from pathlib import Path

import numpy as np
import torch

MAGIC = b"CLN1"
INT8_LIMIT = 127


def fuse_batch_norm(sd: dict, conv: str, norm: str, eps: float = 1e-5):
    """Return (weight, bias) of the single convolution equal to conv + norm."""
    weight = sd[f"{conv}.weight"].double()
    gain = sd[f"{norm}.weight"].double() / torch.sqrt(sd[f"{norm}.running_var"].double() + eps)
    bias = sd[f"{norm}.bias"].double() - sd[f"{norm}.running_mean"].double() * gain
    return (weight * gain.view(-1, 1, 1, 1)).numpy(), bias.numpy()


def fused_layers(sd: dict) -> list[tuple[str, np.ndarray, np.ndarray]]:
    """List every layer of a resnet_v1 snapshot as (name, weight, bias), in run order."""
    layers = [("stem", *fuse_batch_norm(sd, "stem.0", "stem.1"))]
    n_blocks = len({k.split(".")[1] for k in sd if k.startswith("res_blocks.")})
    for n in range(n_blocks):
        base = f"res_blocks.{n}.block"
        layers.append((f"block{n}.a", *fuse_batch_norm(sd, f"{base}.0", f"{base}.1")))
        layers.append((f"block{n}.b", *fuse_batch_norm(sd, f"{base}.3", f"{base}.4")))
    layers.append(("head.conv", *fuse_batch_norm(sd, "head.0", "head.1")))
    for name, key in (("head.fc1", "head.4"), ("head.fc2", "head.6")):
        layers.append((name, sd[f"{key}.weight"].double().numpy(), sd[f"{key}.bias"].double().numpy()))
    return layers


def quantise(weight: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Return (int8 weights, float32 scale per output channel)."""
    flat = weight.reshape(weight.shape[0], -1)
    peak = np.abs(flat).max(axis=1)
    scale = np.where(peak > 0, peak / INT8_LIMIT, 1.0).astype(np.float32)
    return np.rint(flat / scale[:, None]).astype(np.int8), scale


def dequantise(ints: np.ndarray, scale: np.ndarray, shape: tuple[int, ...]) -> np.ndarray:
    """Rebuild the float32 weights the browser will actually compute with."""
    return (ints.astype(np.float32) * scale[:, None]).reshape(shape)


def write_model(layers: list, board_size: int, out_path: Path) -> int:
    """Write layers as magic + JSON header + payload. Returns the file size in bytes."""
    header_layers, payload = [], b""
    for name, weight, bias in layers:
        ints, scale = quantise(weight)
        header_layers.append({"name": name, "shape": list(weight.shape), "offset": len(payload)})
        payload += scale.tobytes() + bias.astype(np.float32).tobytes() + ints.tobytes()
        payload += b"\0" * (-len(payload) % 4)
    header = json.dumps({"boardSize": board_size, "layers": header_layers}).encode()
    header += b" " * (-len(header) % 4)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(MAGIC + struct.pack("<I", len(header)) + header + payload)
    return out_path.stat().st_size


def quantised_forward(layers: list, obs: np.ndarray) -> np.ndarray:
    """Reference forward pass using the quantised weights. obs is (B, C, N, N)."""
    from torch.nn import functional as F

    parts = {}
    for name, weight, bias in layers:
        ints, scale = quantise(weight)
        parts[name] = (torch.from_numpy(dequantise(ints, scale, weight.shape)),
                       torch.from_numpy(bias.astype(np.float32)))
    x = F.relu(F.conv2d(torch.from_numpy(obs), *parts["stem"], padding=1))
    n_blocks = sum(name.endswith(".a") for name in parts)
    for n in range(n_blocks):
        inner = F.relu(F.conv2d(x, *parts[f"block{n}.a"], padding=1))
        x = F.relu(F.conv2d(inner, *parts[f"block{n}.b"], padding=1) + x)
    x = F.relu(F.conv2d(x, *parts["head.conv"])).flatten(1)
    x = F.relu(F.linear(x, *parts["head.fc1"]))
    return F.linear(x, *parts["head.fc2"]).numpy()
