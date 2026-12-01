#!/usr/bin/env python3
"""
The Commit tab of the SDA tracks (コミット in the Japanese track).

Students edit the files in FILES in the Instruqt Editor tab: showcase.yaml in Labs 1 and 4 and
the bonus, and the bug in internal/market/market.go in Lab 2. The Editor runs in their own
browser, so Japanese input and emoji work (the Harness Code web editor drops them; see
CODE-6924), and the Harness tab can stay on the pipeline. This panel commits the files the
student changed to the sda-showcase repo through the Harness Code API, in one commit, either
straight to main or to a branch for a pull request. Git and credentials never touch the
student's files.

    commit_panel.py serve     # the web panel (port SDA_PANEL_PORT, default 8020)
    commit_panel.py sync      # overwrite the local copies with main's (challenge setup, Skip)

Setup copies this file next to sda_checks.py and runs `serve` as a systemd service.
SDA_PANEL_LANG picks the panel's language: "ja" (the default) or "en".
"""

import difflib
import html
import json
import os
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sda_checks as sda  # noqa: E402

# The files the Editor tab holds, relative to the repo root
FILES = ["showcase.yaml", "internal/market/market.go"]
LOCAL_DIR = os.getenv("SDA_LOCAL_DIR", "/root/sda-showcase")
# Per file, two copies the student never sees:
# - MAIN_DIR: main's text at the last sync or commit to main. A file counts as changed only if
#   the Editor's copy differs from it, so a file someone fixed in the web editor or with Skip
#   is never committed back over the fix.
# - BASE_DIR: the text the panel last synced or committed. If the target branch holds anything
#   else, someone changed it outside the panel, and a commit would clobber their change.
MAIN_DIR = os.path.join(sda.SDA_DIR, "panel-main")
BASE_DIR = os.path.join(sda.SDA_DIR, "panel-base")
PORT = int(os.getenv("SDA_PANEL_PORT", "8020"))
DEFAULT_BRANCH = "brand-my-app"
BRANCH_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,99}")
LOCK = threading.Lock()
LANG = "en" if os.getenv("SDA_PANEL_LANG", "ja").lower().startswith("en") else "ja"

# Everything the panel says, in each track's language
TEXT = {
    "ja": {
        "invalid": "showcase.yaml に問題があります: {problem}。エディターで修正して保存し、もう一度コミットしてください。",
        "bad_branch": "ブランチ名には英数字、ハイフン、ピリオド、アンダースコアだけを使ってください（例: brand-my-app）。",
        "branch_is_main": "新しいブランチの名前を main 以外にしてください。main に直接コミットする場合は、上の選択肢を選びます。",
        "read_failed": "Harness Code から {path} を読み込めませんでした。数秒後にもう一度お試しください。",
        "where_branch": "ブランチ {branch}",
        "unchanged": "{where} と同じ内容で、コミットする変更がありません。エディターで変更を保存しましたか？",
        "changed_elsewhere": ("main（またはブランチ）の {path} が、このパネル以外の方法で更新されています。"
                              "「main の最新版を取得」をクリックして最新版を読み込み、もう一度変更してください。"),
        "commit_failed": "コミットに失敗しました: {error}",
        "to_main": "main にコミットしました（{sha}）。",
        "to_branch": "ブランチ {branch} にコミットしました（{sha}）。プルリクエストがあれば、自動で更新されます。",
        "new_branch": ("新しいブランチ {branch} を作成してコミットしました（{sha}）。"
                       "Harness タブでプルリクエストを作成してください。"),
        "synced": "main の最新版をエディターに読み込みました。エディタータブでファイルを開き直してください。",
        "lang": "ja", "title": "コミット", "heading": "変更をコミットする",
        "font": '-apple-system, "Hiragino Sans", "Noto Sans JP", "Segoe UI", sans-serif',
        "legend": "コミット先", "to_new_branch": "新しいブランチを作成してコミットする（プルリクエスト用）:",
        "to_main_option": "main に直接コミットする", "message_label": "コミットメッセージ:",
        "button": "コミット", "default_message": "{files} を更新", "and": "、",
        "contents": "コミットされる変更（エディターで保存済みのファイルと main の差分）:",
        "none_yet": "（まだ変更はありません。エディターでファイルを編集して保存してください）",
        "sync_confirm": "エディターのファイルを main の内容で上書きします。保存した変更は失われます。よろしいですか？",
        "sync_button": "main の最新版を取得",
    },
    "en": {
        "invalid": "showcase.yaml has a problem: {problem}. Fix it in the Editor tab, save, and commit again.",
        "bad_branch": "Use only letters, numbers, hyphens, periods and underscores in the branch name (for example brand-my-app).",
        "branch_is_main": "Give the new branch a name other than main. To commit straight to main, pick that option above.",
        "read_failed": "Couldn't read {path} from Harness Code. Try again in a few seconds.",
        "where_branch": "branch {branch}",
        "unchanged": "Nothing to commit: your files match {where}. Did you save your change in the Editor tab?",
        "changed_elsewhere": ("{path} on main (or the branch) was changed outside this panel. Click Get "
                              "the latest from main to load it, then make your change again."),
        "commit_failed": "The commit failed: {error}",
        "to_main": "Committed to main ({sha}).",
        "to_branch": "Committed to branch {branch} ({sha}). Its pull request, if it has one, picks up the change.",
        "new_branch": ("Created branch {branch} and committed to it ({sha}). Open a pull request for it in the "
                       "Harness tab."),
        "synced": "Loaded main's files into the editor. Reopen the file in the Editor tab.",
        "lang": "en", "title": "Commit", "heading": "Commit your changes",
        "font": '-apple-system, "Segoe UI", sans-serif',
        "legend": "Commit to", "to_new_branch": "A new branch, for a pull request:",
        "to_main_option": "Straight to main", "message_label": "Commit message:",
        "button": "Commit", "default_message": "Update {files}", "and": " and ",
        "contents": "What will be committed (your saved files, compared with main):",
        "none_yet": "(no changes yet: edit a file in the Editor tab and save it)",
        "sync_confirm": "This replaces the files in the editor with main's copies, and loses any saved changes. Continue?",
        "sync_button": "Get the latest from main",
    },
}


def t(key, **values):
    return TEXT[LANG][key].format(**values)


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
    """Copy main's files into the editor folder. Returns True if every file was read, else None."""
    ok = True
    for path in FILES:
        text = sda.code_file(path)
        if text is None:
            ok = False
            continue
        for folder in (LOCAL_DIR, MAIN_DIR, BASE_DIR):
            _write(os.path.join(folder, path), text)
    return True if ok else None


def changed_files():
    """The files the student saved a change to since main's copy was loaded, as {path: text}."""
    changed = {}
    for path in FILES:
        local = _read(os.path.join(LOCAL_DIR, path))
        if local is None or local == _read(os.path.join(MAIN_DIR, path)):
            continue
        if local == sda.code_file(path):
            # main caught up, through a merged pull request (Lab 1) or someone else's commit
            _write(os.path.join(MAIN_DIR, path), local)
            _write(os.path.join(BASE_DIR, path), local)
            continue
        changed[path] = local
    return changed


def default_message(paths):
    return t("default_message", files=t("and").join(paths or FILES[:1]))


def branch_exists(name):
    r = sda.code("GET", f"/branches/{quote(name, safe='')}", params=sda.scope())
    return r is not None and r.status_code == 200


def commit(target, branch, message):
    """Commit the changed files. Returns (ok, message in the panel's language)."""
    changed = changed_files()
    if "showcase.yaml" in changed:
        problem = sda.validate_showcase(changed["showcase.yaml"])
        if problem:
            return False, t("invalid", problem=problem)

    if target == "main":
        branch, exists = "main", True
    else:
        branch = branch.strip()
        if not BRANCH_RE.fullmatch(branch):
            return False, t("bad_branch")
        if branch == "main":
            return False, t("branch_is_main")
        exists = branch_exists(branch)

    files = {}
    for path, local in changed.items():
        current = sda.code_file(path, branch if exists else "main")
        if current is None:
            return False, t("read_failed", path=path)
        if current == local:
            continue  # already there
        base = _read(os.path.join(BASE_DIR, path))
        if base is not None and current not in (base, local):
            return False, t("changed_elsewhere", path=path)
        files[path] = local
    if not files:
        where = t("where_branch", branch=branch) if exists and branch != "main" else "main"
        return False, t("unchanged", where=where)

    message = message.strip() or default_message(list(files))
    try:
        if exists:
            result = sda.commit_files(files, message, branch=branch)
        else:
            result = sda.commit_files(files, message, branch="main", new_branch=branch)
    except SystemExit as e:  # sda.must() exits with a readable message
        return False, t("commit_failed", error=e)
    for path, text in files.items():
        _write(os.path.join(BASE_DIR, path), text)
        if branch == "main":
            _write(os.path.join(MAIN_DIR, path), text)
    sha = str((result or {}).get("commit_id") or "")[:7]
    if branch == "main":
        return True, t("to_main", sha=sha)
    if exists:
        return True, t("to_branch", branch=branch, sha=sha)
    return True, t("new_branch", branch=branch, sha=sha)


def diff(changed):
    """A unified diff of the changed files against main's copies, for the page."""
    out = []
    for path, local in changed.items():
        main = _read(os.path.join(MAIN_DIR, path)) or ""
        out.extend(difflib.unified_diff(main.splitlines(keepends=True), local.splitlines(keepends=True),
                                        f"main/{path}", path))
    return "".join(out)


# ------------------------------------------------------------------------------------------
# The page
# ------------------------------------------------------------------------------------------
PAGE = """<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><title>{title}</title>
<style>
 body {{ font-family: {font};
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
<h2>{heading}</h2>
{message}
<form method="post" action="commit">
 <fieldset><legend>{legend}</legend>
  <label><input type="radio" name="target" value="branch" {branch_checked}>
   {to_new_branch}
   <input type="text" name="branch" value="{branch}"></label>
  <label><input type="radio" name="target" value="main" {main_checked}> {to_main_option}</label>
 </fieldset>
 <label>{message_label} <input type="text" name="message" value="{commit_message}"></label>
 <p><button type="submit">{button}</button></p>
</form>
<p>{contents}</p>
<pre>{diff}</pre>
<form method="post" action="sync" onsubmit="return confirm({sync_confirm});">
 <button type="submit" class="secondary">{sync_button}</button>
</form>
</body></html>"""


def render(message="", ok=True, target=None, branch=DEFAULT_BRANCH, commit_message=""):
    if target is None:
        # Until the first pull request merges (Lab 1), default to a branch; after that, to main
        target = "main" if sda.pull_requests("merged") else "branch"
    changed = changed_files()
    changes = diff(changed)
    box = f'<div class="msg {"ok" if ok else "err"}">{html.escape(message)}</div>' if message else ""
    labels = {k: html.escape(t(k)) for k in (
        "lang", "title", "heading", "legend", "to_new_branch", "to_main_option", "message_label",
        "button", "sync_button")}
    return PAGE.format(
        **labels,
        font=t("font"),
        sync_confirm=html.escape(json.dumps(t("sync_confirm"))),
        contents=html.escape(t("contents")),
        message=box,
        branch_checked="checked" if target == "branch" else "",
        main_checked="checked" if target == "main" else "",
        branch=html.escape(branch or DEFAULT_BRANCH),
        commit_message=html.escape(commit_message or default_message(list(changed))),
        diff=html.escape(changes) if changes else html.escape(t("none_yet")),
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
                msg = t("synced") if ok else t("read_failed")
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
        sys.exit(0 if sync() is not None else "Could not read every file from main")
    serve()
