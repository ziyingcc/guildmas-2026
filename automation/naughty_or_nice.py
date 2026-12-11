#!/usr/bin/env python3
"""Naughty-or-Nice Repo Audit for 12 Days of Guildmas (Stop D).

Scans a repository for TODO/FIXME/HACK/XXX markers and stale git branches,
writes a festive Markdown report, and optionally posts to a webhook.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path

MARKER_RE = re.compile(r"\b(FIXME|HACK|XXX|TODO)\b[:\s-]*(.*)")
SKIP_DIRS = {".git", "node_modules", ".next", "dist", "build", "__pycache__", ".venv", "venv"}
TEXT_EXTS = {
    ".py", ".js", ".ts", ".tsx", ".jsx", ".html", ".css", ".md",
    ".yml", ".yaml", ".json", ".sh", ".go", ".rs", ".java",
}


def scan_markers(root: Path) -> tuple[list[dict], list[dict]]:
    """Return (naughty_items, todo_items) found under root."""
    naughty: list[dict] = []
    todos: list[dict] = []

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            fpath = Path(dirpath) / fname
            if fpath.suffix.lower() not in TEXT_EXTS:
                continue
            if fpath.name == "naughty_or_nice.py":
                continue
            try:
                content = fpath.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            rel = str(fpath.relative_to(root))
            for idx, line in enumerate(content.splitlines(), start=1):
                m = MARKER_RE.search(line)
                if not m:
                    continue
                tag, msg = m.group(1), m.group(2).strip()
                entry = {"file": rel, "line": idx, "tag": tag, "message": msg or "(no details)"}
                if tag in {"FIXME", "HACK", "XXX"}:
                    naughty.append(entry)
                else:
                    todos.append(entry)
    return naughty, todos


def get_git_branches(root: Path) -> list[str]:
    """Return local/remote branch names if root is a git repository."""
    try:
        res = subprocess.run(
            ["git", "-C", str(root), "branch", "--format=%(refname:short)"],
            capture_output=True,
            text=True,
            check=True,
        )
        return [b.strip() for b in res.stdout.splitlines() if b.strip()]
    except Exception:
        return []


def build_report(root: Path, naughty: list[dict], todos: list[dict], branches: list[str]) -> str:
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# Guildmas Naughty-or-Nice Report",
        "",
        f"- **Repository**: `{root.name}`",
        f"- **Generated**: {now}",
        f"- **Branches**: {', '.join(f'`{b}`' for b in branches) if branches else 'N/A (not a git repo)'}",
        f"- **Naughty (FIXME/HACK/XXX)**: {len(naughty)}",
        f"- **Wish List (TODO)**: {len(todos)}",
        "",
        "## Naughty List (Fix Before Dec 12)",
    ]
    if naughty:
        for item in naughty[:25]:
            lines.append(f"- `{item['file']}:{item['line']}` **[{item['tag']}]** {item['message']}")
    else:
        lines.append("- None! Every module is on Santa's Nice List.")

    lines.extend(["", "## Holiday Wish List (TODOs)"])
    if todos:
        for item in todos[:25]:
            lines.append(f"- `{item['file']}:{item['line']}` **[{item['tag']}]** {item['message']}")
    else:
        lines.append("- Zero lingering TODOs!")

    return "\n".join(lines) + "\n"


def post_webhook(url: str, report: str) -> None:
    payload = json.dumps({"text": report}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(f"Webhook posted: HTTP {resp.status}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Guildmas Stop D Naughty-or-Nice Scanner")
    parser.add_argument("--repo", default=".", help="Path to repository root")
    parser.add_argument("--out", default="GUILDFEST_REPORT.md", help="Output markdown report path")
    parser.add_argument("--webhook-url", default="", help="Optional Slack/Discord webhook URL")
    args = parser.parse_args()

    root = Path(args.repo).resolve()
    naughty, todos = scan_markers(root)
    branches = get_git_branches(root)
    report = build_report(root, naughty, todos, branches)

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = root / out_path
    out_path.write_text(report, encoding="utf-8")

    print(report)
    print(f"Saved report to {out_path}")

    if args.webhook_url:
        post_webhook(args.webhook_url, report)


if __name__ == "__main__":
    main()
