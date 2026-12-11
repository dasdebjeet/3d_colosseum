"""Blender UI-side watcher. Reloads only after a successful local preview build."""
import json
import time
from pathlib import Path
import bpy
from bpy.app.handlers import persistent

ROOT = Path(__file__).resolve().parents[1]
BLEND = ROOT / "output" / "colosseum.blend"
MARKER = ROOT / "output" / "preview-ready.json"
_state = {"token": None, "reloading": False}


def _read_marker():
    try:
        data = json.loads(MARKER.read_text(encoding="utf-8"))
        return str(data.get("commit", "")) + ":" + str(data.get("built_at", ""))
    except (OSError, ValueError, TypeError):
        return None


def _watch():
    if not bpy.data.filepath:
        return 5.0
    token = _read_marker()
    if token and token != _state["token"] and BLEND.exists():
        _state["token"] = token
        if Path(bpy.data.filepath).resolve() != BLEND.resolve():
            print("[Colosseum Live Preview] New build detected; open output/colosseum.blend manually once.")
        else:
            print("[Colosseum Live Preview] New build detected; refreshing scene.")
            _state["reloading"] = True
            bpy.ops.wm.open_mainfile(filepath=str(BLEND))
            return None
    return 3.0


@persistent
def _after_load(_dummy):
    if _state["reloading"]:
        _state["reloading"] = False
        _state["token"] = _read_marker()
    if not bpy.app.timers.is_registered(_watch):
        bpy.app.timers.register(_watch, first_interval=3.0, persistent=True)


if _after_load not in bpy.app.handlers.load_post:
    bpy.app.handlers.load_post.append(_after_load)

_state["token"] = _read_marker()
if not bpy.app.timers.is_registered(_watch):
    bpy.app.timers.register(_watch, first_interval=3.0, persistent=True)
print("[Colosseum Live Preview] Auto-reload is active.")
