"""Local Colosseum live-preview supervisor (Windows).

Run once with: py tools/live_preview.py
It fast-forwards a clean development checkout, builds a preview locally,
and keeps one Blender UI session refreshed as new development commits arrive.
No GitHub Actions are used.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"
OUTPUT = ROOT / "output"
BLENDER = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
BRANCH = "development"
POLL_SECONDS = 30
BUILD_SCRIPT = ROOT / "blender" / "build_colosseum.py"
RELOAD_MARKER = OUTPUT / "preview-ready.json"
LOG = OUTPUT / "live-preview-build.log"


def run(args, *, check=True, capture=True):
    result = subprocess.run(
        args, cwd=ROOT, text=True,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.STDOUT if capture else None,
        check=False,
    )
    if check and result.returncode:
        raise RuntimeError((result.stdout or "")[-6000:])
    return result.stdout.strip() if capture else result.returncode


def git(*args):
    return run(["git", *args])


def dirty_paths():
    status = git("status", "--porcelain")
    return [line[3:] for line in status.splitlines() if len(line) > 3]


def clean_checkout():
    # Older checkouts may contain these generated folders before the updated
    # .gitignore has been pulled. They are safe to ignore; source edits are not.
    generated = ("dist/", "node_modules/")
    return all(
        path.startswith(generated) and line.startswith("?? ")
        for line, path in [
            (line, line[3:]) for line in git("status", "--porcelain").splitlines()
            if len(line) > 3
        ]
    )


def sync_development():
    git("fetch", "origin", BRANCH)
    local = git("rev-parse", "HEAD")
    remote = git("rev-parse", f"origin/{BRANCH}")
    if local == remote:
        return local, False
    if not clean_checkout():
        paths = dirty_paths()
        print("[Live Preview] Source changes detected; refusing to overwrite them: " +
              ", ".join(paths[:8]), flush=True)
        return local, False
    # Only fast-forward. Never reset, force-pull, or touch another branch.
    git("pull", "--ff-only", "origin", BRANCH)
    return git("rev-parse", "HEAD"), True


def build(commit):
    OUTPUT.mkdir(exist_ok=True)
    report_path = OUTPUT / "preview-renders.json"
    # Never let a successful Blender exit validate a report left by an older
    # build. If this run does not write a new report, fail with a clear message.
    report_path.unlink(missing_ok=True)
    env = os.environ.copy()
    env["COLOSSEUM_RENDER_QUALITY"] = "preview"
    env["COLOSSEUM_BUILD_COMMIT"] = commit
    command = [str(BLENDER), "--background", "--python", str(BUILD_SCRIPT)]
    print(f"[Live Preview] Building {commit[:10]} locally...", flush=True)
    with LOG.open("a", encoding="utf-8") as log:
        log.write(f"\n\n===== {time.strftime('%Y-%m-%d %H:%M:%S')} | {commit} =====\n")
        log.flush()
        result = subprocess.run(command, cwd=ROOT, env=env, stdout=log,
                                stderr=subprocess.STDOUT, check=False)
    if result.returncode:
        print(f"[Live Preview] Build failed (Blender exit %d). See %s" %
              (result.returncode, LOG), flush=True)
        return False
    blend = OUTPUT / "colosseum.blend"
    if not blend.exists() or not report_path.exists():
        print("[Live Preview] This Blender run produced no fresh .blend or preview QA report. See " +
              str(LOG), flush=True)
        return False
    try:
        report = json.loads(report_path.read_text(encoding="utf-8"))
        renders = report.get("renders", [])
        expected = {
            "colosseum-south.png",
            "colosseum-exterior.png",
            "colosseum-three-quarter.png",
            "colosseum-interior-wall.png",
            "colosseum-cutaway.png",
        }
        actual = {item.get("file") for item in renders}
        if report.get("commit") != commit:
            raise ValueError("preview report does not belong to this commit")
        if not report.get("all_renders_present") or len(renders) != 5 or actual != expected:
            raise ValueError("expected exactly five fresh review renders; found: " +
                             ", ".join(sorted(str(name) for name in actual)))
        missing = [item.get("file") for item in renders
                   if not item.get("exists") or item.get("bytes", 0) <= 10000]
        if missing:
            raise ValueError("missing or undersized render(s): " + ", ".join(missing))
    except (OSError, ValueError, TypeError) as exc:
        print(f"[Live Preview] Preview QA failed: {exc}. See {LOG}", flush=True)
        return False
    marker = {
        "commit": commit,
        "built_at": time.time(),
        "blend_mtime": blend.stat().st_mtime,
    }
    RELOAD_MARKER.write_text(json.dumps(marker), encoding="utf-8")
    print(f"[Live Preview] Ready: {blend}", flush=True)
    return True


def launch_blender_ui():
    blend = OUTPUT / "colosseum.blend"
    watcher = TOOLS / "blender_auto_reload.py"
    subprocess.Popen([str(BLENDER), str(blend), "--python", str(watcher)], cwd=ROOT)
    print("[Live Preview] Blender opened. Keep this window and the supervisor running.", flush=True)


def main():
    if not BLENDER.exists():
        raise SystemExit(f"Blender not found: {BLENDER}")
    if git("branch", "--show-current") != BRANCH:
        raise SystemExit(f"Switch to '{BRANCH}' before starting Live Preview.")
    OUTPUT.mkdir(exist_ok=True)
    commit, _ = sync_development()
    if not build(commit):
        raise SystemExit("Initial preview build failed; inspect output/live-preview-build.log")
    launch_blender_ui()
    built_commit = commit
    print("[Live Preview] Watching origin/development. Ctrl+C stops the watcher.", flush=True)
    while True:
        time.sleep(POLL_SECONDS)
        try:
            commit, changed = sync_development()
            if commit != built_commit:
                if not clean_checkout():
                    paths = dirty_paths()
                    print("[Live Preview] Waiting for source changes to be saved or committed: " +
                          ", ".join(paths[:8]), flush=True)
                    continue
                if build(commit):
                    built_commit = commit
        except Exception as exc:
            print(f"[Live Preview] Check failed (will retry): {exc}", flush=True)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[Live Preview] Stopped. Blender remains open.", flush=True)
