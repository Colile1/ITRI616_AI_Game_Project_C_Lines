"""checkpoint.py
Purpose: Save everything a training run needs to continue after an interruption,
         and load it again. Practice games in memory are not saved: they are large
         and are replaced within a few hundred games.
Author: Colile
"""

from __future__ import annotations
import os
from pathlib import Path

import torch

FILE_NAME = "checkpoint.pt"


def save_checkpoint(run_dir: Path, agent, progress: dict) -> Path:
    """Write the checkpoint in one step, so an interruption never leaves half a file.

    Inputs: run_dir; agent (a training DQNAgent); progress - plain numbers, strings,
            lists and tuples, including "game", the last finished game.
    Output: path of the file.
    """
    target = Path(run_dir) / FILE_NAME
    waiting = target.with_suffix(".tmp")
    torch.save({
        "online": agent.state_dict(),
        "target": agent._target.state_dict(),
        "optimizer": agent._optimizer.state_dict(),
        "in_channels": agent.in_channels,
        "progress": progress,
    }, waiting)
    os.replace(waiting, target)
    return target


def load_checkpoint(run_dir: Path, agent) -> dict | None:
    """Restore the agent. Output: the saved progress, or None when there is no checkpoint.

    Raises ValueError when the checkpoint was made with a different input encoding.
    """
    path = Path(run_dir) / FILE_NAME
    if not path.exists():
        return None
    data = torch.load(path, map_location="cpu", weights_only=True)
    if data["in_channels"] != agent.in_channels:
        raise ValueError(f"{path} uses {data['in_channels']} input layers, not {agent.in_channels}. "
                         "Resume with the same --channels value, or use a new --run-id.")
    agent.load_state_dict(data["online"])
    agent._target.load_state_dict(data["target"])
    agent._optimizer.load_state_dict(data["optimizer"])
    return data["progress"]
