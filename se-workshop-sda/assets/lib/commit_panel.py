#!/usr/bin/env python3
"""
The コミット (commit) tab of the Japanese SDA track.

Students edit showcase.yaml in the Instruqt エディター tab, which runs in their own browser,
so Japanese input and emoji work. (The Harness Code web editor drops them; see CODE-6924.)
This panel commits that file to the sda-showcase repo through the Harness Code API, either
straight to main or to a branch for a pull request. Git and credentials never touch the
student's files.

    commit_panel.py serve     # the web panel (port SDA_PANEL_PORT, default 8020)
    commit_panel.py sync      # overwrite the local copy with main's (challenge setup, Skip)

Setup copies this file next to sda_checks.py and runs `serve` as a systemd service.
"""

import html
import os
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sda_checks as sda  # noqa: E402

FILE = "showcase.yaml"
LOCAL_DIR = os.getenv("SDA_LOCAL_DIR", "/root/sda-showcase")
LOCAL = os.path.join(LOCAL_DIR, FILE)
# The text the panel last synced or committed. If the target branch holds anything else, someone
# changed it outside the panel (the web editor, a Skip button) and a commit would clobber it.
BASE = os.path.join(sda.SDA_DIR, "panel-base.yaml")
PORT = int(os.getenv("SDA_PANEL_PORT", "8020"))
DEFAULT_BRANCH = "brand-my-app"
BRANCH_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,99}")
LOCK = threading.Lock()


def _read(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def _write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def sync():
    """Copy main's showcase.yaml into the editor folder. Returns the text, or None."""
    text = sda.code_file(FILE)
    if text is None:
        return None
    _write(LOCAL, text)
    _write(BASE, text)
    return text


def branch_exists(name):
    r = sda.code("GET", f"/branches/{quote(name, safe='')}", params=sda.scope())
    return r is not None and r.status_code == 200


def commit(target, branch, message):
    """Commit the local file. Returns (ok, message in Japanese)."""
    local = _read(LOCAL)
    if local is None:
        return False, (f"{LOCAL} が見つかりません。「main の最新版を取得」をクリックしてから、"
                       "エディターで編集してください。")
    problem = sda.validate_showcase(local)
    if problem:
        return False, (f"showcase.yaml に問題があります: {problem}。エディターで修正して保存し、"
                       "もう一度コミットしてください。")

    if target == "main":
        branch, exists = "main", True
    else:
        branch = branch.strip()
        if not BRANCH_RE.fullmatch(branch):
            return False, "ブランチ名には英数字、ハイフン、ピリオド、アンダースコアだけを使ってください（例: brand-my-app）。"
        if branch == "main":
            return False, "新しいブランチの名前を main 以外にしてください。main に直接コミットする場合は、上の選択肢を選びます。"
        exists = branch_exists(branch)

    current = sda.code_file(FILE, branch if exists else "main")
    if current is None:
        return False, "Harness Code から showcase.yaml を読み込めませんでした。数秒後にもう一度お試しください。"
    if current == local:
        where = f"ブランチ {branch}" if exists else "main"
        return False, f"{where} の showcase.yaml と同じ内容です。エディターで変更を保存しましたか？"
    base = _read(BASE)
    if base is not None and current not in (base, local):
        return False, ("main（またはブランチ）の showcase.yaml が、このパネル以外の方法で更新されています。"
                       "「main の最新版を取得」をクリックして最新版を読み込み、もう一度変更してください。")

    message = message.strip() or "Update showcase.yaml"
    try:
        if exists:
            result = sda.commit_file(FILE, local, message, branch=branch)
        else:
            result = sda.commit_file(FILE, local, message, branch="main", new_branch=branch)
    except SystemExit as e:  # sda.must() exits with a readable message
        return False, f"コミットに失敗しました: {e}"
    _write(BASE, local)
    sha = str((result or {}).get("commit_id") or "")[:7]
    if branch == "main":
        return True, f"main にコミットしました（{sha}）。"
    if exists:
        return True, f"ブランチ {branch} にコミットしました（{sha}）。プルリクエストがあれば、自動で更新されます。"
    return True, (f"新しいブランチ {branch} を作成してコミットしました（{sha}）。"
                  "Harness タブでプルリクエストを作成してください。")


# ------------------------------------------------------------------------------------------
# The page
# ------------------------------------------------------------------------------------------
PAGE = """<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><title>コミット</title>
<style>
 body {{ font-family: -apple-system, "Hiragino Sans", "Noto Sans JP", "Segoe UI", sans-serif;
        background: #0b1220; color: #e6edf3; margin: 1.5rem; max-width: 52rem; }}
 h2 {{ color: cyan; margin-top: 0; }}
 .msg {{ padding: .75rem 1rem; border-radius: 6px; margin-bottom: 1rem; }}
 .ok {{ background: #0f3d2a; border: 1px solid #2ea043; }}
 .err {{ background: #3d1414; border: 1px solid #f85149; }}
 fieldset {{ border: 1px solid #30363d; border-radius: 6px; margin-bottom: 1rem; }}
 label {{ display: block; margin: .4rem 0; }}
 input[type=text] {{ background: #0d1117; color: #e6edf3; border: 1px solid #30363d;
        border-radius: 4px; padding: .3rem .5rem; width: 22rem; }}
 button {{ background: #00ade4; color: #07090c; border: 0; border-radius: 4px;
        padding: .5rem 1.2rem; font-weight: 700; cursor: pointer; }}
 button.secondary {{ background: #30363d; color: #e6edf3; }}
 pre {{ background: #0d1117; border: 1px solid #30363d; border-radius: 6px; padding: .75rem;
        white-space: pre-wrap; font-size: .85rem; }}
</style></head><body>
<h2>showcase.yaml をコミットする</h2>
{message}
<form method="post" action="commit">
 <fieldset><legend>コミット先</legend>
  <label><input type="radio" name="target" value="branch" {branch_checked}>
   新しいブランチを作成してコミットする（プルリクエスト用）:
   <input type="text" name="branch" value="{branch}"></label>
  <label><input type="radio" name="target" value="main" {main_checked}> main に直接コミットする</label>
 </fieldset>
 <label>コミットメッセージ: <input type="text" name="message" value="{commit_message}"></label>
 <p><button type="submit">コミット</button></p>
</form>
<p>コミットされる内容（エディターで保存済みの {local_path}）:</p>
<pre>{local}</pre>
<form method="post" action="sync"
      onsubmit="return confirm('エディターの showcase.yaml を main の内容で上書きします。よろしいですか？');">
 <button type="submit" class="secondary">main の最新版を取得</button>
</form>
</body></html>"""


def render(message="", ok=True, target=None, branch=DEFAULT_BRANCH, commit_message=""):
    if target is None:
        # Until the first pull request merges (Lab 1), default to a branch; after that, to main
        target = "main" if sda.pull_requests("merged") else "branch"
    local = _read(LOCAL)
    box = f'<div class="msg {"ok" if ok else "err"}">{html.escape(message)}</div>' if message else ""
    return PAGE.format(
        message=box,
        branch_checked="checked" if target == "branch" else "",
        main_checked="checked" if target == "main" else "",
        branch=html.escape(branch or DEFAULT_BRANCH),
        commit_message=html.escape(commit_message or "showcase.yaml を更新"),
        local_path=html.escape(LOCAL),
        local=html.escape(local) if local is not None else "（まだありません）",
    )


class Handler(BaseHTTPRequestHandler):
    def _send(self, body, status=200):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.split("?")[0].rstrip("/").endswith(("commit", "sync")):
            self.send_response(303)
            self.send_header("Location", "./")
            self.end_headers()
            return
        self._send(render())

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        form = {k: v[0] for k, v in parse_qs(self.rfile.read(length).decode("utf-8")).items()}
        action = self.path.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
        with LOCK:
            if action == "sync":
                ok = sync() is not None
                msg = ("main の最新版をエディターに読み込みました。エディタータブでファイルを開き直してください。" if ok
                       else "Harness Code から showcase.yaml を読み込めませんでした。数秒後にもう一度お試しください。")
                self._send(render(msg, ok))
                return
            target = "main" if form.get("target") == "main" else "branch"
            ok, msg = commit(target, form.get("branch", DEFAULT_BRANCH), form.get("message", ""))
            self._send(render(msg, ok, target=target, branch=form.get("branch", DEFAULT_BRANCH),
                              commit_message=form.get("message", "")))

    def log_message(self, fmt, *args):
        print(f"{self.address_string()} {fmt % args}", flush=True)


def serve():
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "serve"
    if cmd == "sync":
        sys.exit(0 if sync() is not None else "Could not read showcase.yaml from main")
    serve()
