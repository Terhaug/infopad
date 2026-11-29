#!/usr/bin/env python3
"""Minimal Trello CLI for the InfoPad board only.

Safety rules (enforced in code, not just by convention):
  * Every request is scoped to ONE board (TRELLO_BOARD_ID, default VWm9lvRu).
    Any card/list that does not belong to that board is refused.
  * Claude may only CREATE cards/lists whose title contains "*C*"
    (the prefix is added automatically if missing). Never in Done.
  * Claude may UPDATE and COMMENT on any card on the board (owner grant 2026-11-29);
    a *C* card keeps *C* in its name.
  * Claude may MOVE cards only between Backlog, Todo, In Progress and Ready for testing.
    Done belongs to the owner.
  * Nothing is ever deleted or archived.

Credentials are read from .env in the project root (see .env.example):
  TRELLO_API_KEY=...    TRELLO_TOKEN=...

Usage:
  python3 tools/trello.py board                 # lists + cards (titles, ids)
  python3 tools/trello.py dump                  # everything incl. descriptions, checklists, comments
  python3 tools/trello.py card <cardId>         # one card in full
  python3 tools/trello.py create "<List name>" "<Title>" [--desc-file f.md | --desc "text"]
  python3 tools/trello.py update <cardId> [--name "..."] [--desc-file f.md | --desc "text"]
  python3 tools/trello.py comment <cardId> "text"
  python3 tools/trello.py move <cardId> "<List name>"   # workflow lists only
  python3 tools/trello.py create-list "<Name>"
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARK = "*C*"
WORKFLOW = {"backlog", "todo", "in progress", "ready for testing"}
API = "https://api.trello.com/1"


def load_env():
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    key, token = os.environ.get("TRELLO_API_KEY"), os.environ.get("TRELLO_TOKEN")
    if not key or not token:
        sys.exit("Missing TRELLO_API_KEY / TRELLO_TOKEN. Copy .env.example to .env and fill it in.")
    return key, token, os.environ.get("TRELLO_BOARD_ID", "VWm9lvRu")


KEY, TOKEN, BOARD = load_env()


def req(method, path, params=None):
    params = dict(params or {})
    params.update(key=KEY, token=TOKEN)
    url = f"{API}{path}"
    data = None
    if method == "GET":
        url += "?" + urllib.parse.urlencode(params)
    else:
        data = urllib.parse.urlencode(params).encode()
    r = urllib.request.Request(url, data=data, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            return json.loads(resp.read() or "null")
    except urllib.error.HTTPError as e:
        sys.exit(f"Trello {method} {path} failed: {e.code} {e.read().decode()[:300]}")


_board_id = None


def board_id():
    global _board_id
    if _board_id is None:
        _board_id = req("GET", f"/boards/{BOARD}", {"fields": "id"})["id"]
    return _board_id


def guard_card(card_id):
    card = req("GET", f"/cards/{card_id}", {"fields": "name,idBoard,idList"})
    if card["idBoard"] != board_id():
        sys.exit(f"REFUSED: card {card_id} is not on board {BOARD}.")
    return card


def marked(title):
    return title if MARK in title else f"{MARK} {title}"


def board_lists():
    return req("GET", f"/boards/{board_id()}/lists", {"fields": "name"})


def find_list(name):
    lists = board_lists()
    for l in lists:
        if l["name"].strip().lower() == name.strip().lower():
            return l["id"]
    sys.exit(f"List '{name}' not found. Lists: {[l['name'] for l in lists]}")


def opt(args, flag):
    if flag in args:
        i = args.index(flag)
        return args[i + 1]
    return None


def desc_from(args):
    f = opt(args, "--desc-file")
    if f:
        return Path(f).read_text()
    return opt(args, "--desc")


def print_card(c, checklists=None, comments=None):
    print(f"### {c['name']}  [{c['id']}]")
    if c.get("labels"):
        print("Labels:", ", ".join(l.get("name") or l.get("color") for l in c["labels"]))
    if c.get("desc"):
        print(c["desc"])
    for cl in checklists or []:
        print(f"Checklist: {cl['name']}")
        for it in cl["checkItems"]:
            print(f"  [{'x' if it['state'] == 'complete' else ' '}] {it['name']}")
    for cm in comments or []:
        print(f"Comment ({cm['memberCreator']['fullName']}, {cm['date'][:10]}): {cm['data']['text']}")
    print()


def cmd_board(full):
    b = req("GET", f"/boards/{board_id()}", {"fields": "name,desc"})
    print(f"# Board: {b['name']}\n{b.get('desc', '')}\n")
    lists = req("GET", f"/boards/{board_id()}/lists", {"fields": "name"})
    cards = req("GET", f"/boards/{board_id()}/cards",
                {"fields": "name,desc,idList,labels", "checklists": "all" if full else "none"})
    comments = {}
    if full:
        acts = req("GET", f"/boards/{board_id()}/actions", {"filter": "commentCard", "limit": 1000})
        for a in acts:
            comments.setdefault(a["data"]["card"]["id"], []).append(a)
    for l in lists:
        print(f"## List: {l['name']}  [{l['id']}]\n")
        for c in (c for c in cards if c["idList"] == l["id"]):
            if full:
                print_card(c, c.get("checklists"), comments.get(c["id"]))
            else:
                print(f"- {c['name']}  [{c['id']}]")
        print()


def main():
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    cmd = a[0]
    if cmd == "board":
        cmd_board(False)
    elif cmd == "dump":
        cmd_board(True)
    elif cmd == "card":
        guard_card(a[1])
        c = req("GET", f"/cards/{a[1]}", {"fields": "name,desc,labels"})
        cls = req("GET", f"/cards/{a[1]}/checklists")
        cms = req("GET", f"/cards/{a[1]}/actions", {"filter": "commentCard"})
        print_card(c, cls, cms)
    elif cmd == "create":
        if a[1].strip().lower() == "done":
            sys.exit("REFUSED: new cards are not created in Done.")
        lid = find_list(a[1])
        params = {"idList": lid, "name": marked(a[2]), "pos": "bottom"}
        d = desc_from(a)
        if d:
            params["desc"] = d
        c = req("POST", "/cards", params)
        print(f"Created {c['name']} [{c['id']}] {c['shortUrl']}")
    elif cmd == "update":
        card = guard_card(a[1])
        params = {}
        if opt(a, "--name"):
            name = opt(a, "--name")
            params["name"] = marked(name) if MARK in card["name"] else name
        d = desc_from(a)
        if d is not None:
            params["desc"] = d
        c = req("PUT", f"/cards/{a[1]}", params)
        print(f"Updated {c['name']} [{c['id']}]")
    elif cmd == "comment":
        guard_card(a[1])
        req("POST", f"/cards/{a[1]}/actions/comments", {"text": a[2]})
        print("Comment added")
    elif cmd == "move":
        card = guard_card(a[1])
        names = {l["id"]: l["name"] for l in board_lists()}
        current, target = names.get(card["idList"], "?"), a[2]
        for n in (current, target):
            if n.strip().lower() not in WORKFLOW:
                sys.exit(f"REFUSED: moves only between {sorted(WORKFLOW)} ('{current}' -> '{target}').")
        req("PUT", f"/cards/{a[1]}", {"idList": find_list(target), "pos": "bottom"})
        print(f"Moved '{card['name']}': {current} -> {target}")
    elif cmd == "create-list":
        l = req("POST", "/lists", {"idBoard": board_id(), "name": marked(a[1]), "pos": "bottom"})
        print(f"Created list {l['name']} [{l['id']}]")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
