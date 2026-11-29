#!/usr/bin/env python3
"""PreToolUse hook guarding every call to the Trello MCP server (mcp__trello__*).

Fails closed: any tool not explicitly allowed below is blocked, and any
Trello lookup error blocks the call.

Rules (owner grants 2026-11-28 and 2026-11-29):
  * Only the InfoPad board (TRELLO_BOARD_ID, default VWm9lvRu).
  * Tools that take a boardId must pass it explicitly and it must be InfoPad.
  * Cards/lists referenced must belong to InfoPad.
  * Read any card. Edit any card (name, description, checklists, comments), the owner's too.
  * New cards/lists must have "*C*" in the name; a *C* card keeps *C* when renamed.
    New cards are never created in Done.
  * Move cards only between the workflow lists WORKFLOW (Backlog, Todo, In Progress,
    Ready for testing): both the card's current list and the target must be one of them.
    Done is the owner's: Claude never moves cards into or out of it.
  * Nothing is archived, deleted or copied.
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
# Lists Claude may move cards between (by name, case-insensitive). Granted 2026-11-29.
WORKFLOW = {"backlog", "todo", "in progress", "ready for testing"}
DONE = "done"

BOARD_READ = {"get_active_board_info", "get_lists", "get_recent_activity",
              "get_board_labels", "get_board_members", "get_board_custom_fields"}
CARD_READ = {"get_card", "get_card_comments", "get_card_history", "get_checklist_items",
             "get_checklist_by_name", "find_checklist_items_by_description",
             "get_acceptance_criteria"}
CARD_WRITE = {"move_card", "update_card_details", "add_comment", "create_checklist",
              "add_checklist_item", "update_checklist_item"}
# tools whose schema has a boardId param; we require it so a stale
# ~/.trello-mcp/config.json can never redirect calls to another board
TAKES_BOARD = {"move_card", "get_lists", "get_recent_activity", "get_board_labels", "get_board_members",
               "get_board_custom_fields", "get_cards_by_list_id", "add_card_to_list",
               "add_list_to_board"}


def block(msg):
    print(f"Trello guard: {msg}", file=sys.stderr)
    sys.exit(2)


def env():
    f = ROOT / ".env"
    if f.exists():
        for line in f.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    key, token = os.environ.get("TRELLO_API_KEY"), os.environ.get("TRELLO_TOKEN")
    if not key or not token:
        block("TRELLO_API_KEY / TRELLO_TOKEN missing in .env")
    return key, token, os.environ.get("TRELLO_BOARD_ID", "VWm9lvRu")


def get(path, **params):
    key, token, _ = env()
    params.update(key=key, token=token)
    url = f"https://api.trello.com/1{path}?{urllib.parse.urlencode(params)}"
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            return json.loads(r.read())
    except (urllib.error.URLError, ValueError) as e:
        block(f"lookup {path} failed ({e}); blocking to be safe")


def board_ids():
    short = env()[2]
    full = get(f"/boards/{short}", fields="id,shortLink")
    return {short, full["id"], full["shortLink"]}, full["id"]


def main():
    data = json.load(sys.stdin)
    tool = data.get("tool_name", "").split("__")[-1]
    args = data.get("tool_input") or {}
    allowed, full_id = board_ids()

    known = BOARD_READ | CARD_READ | CARD_WRITE | {"get_cards_by_list_id", "add_card_to_list",
                                                   "add_list_to_board"}
    if tool not in known:
        block(f"tool '{tool}' is not allowed on the InfoPad board")

    if tool in TAKES_BOARD and not args.get("boardId"):
        block(f"pass boardId explicitly (boardId=\"{env()[2]}\")")
    if args.get("boardId") and args["boardId"] not in allowed:
        block(f"boardId {args['boardId']} is not the InfoPad board")

    if "listId" in args and tool not in {"move_card", "add_card_to_list", "get_cards_by_list_id"}:
        block(f"{tool} may not take listId (moves only via move_card)")
    target_list = None
    if "listId" in args:
        target_list = get(f"/lists/{args['listId']}", fields="name,idBoard")
        if target_list["idBoard"] != full_id:
            block("list is not on the InfoPad board")

    card = None
    if "cardId" in args:
        card = get(f"/cards/{args['cardId']}", fields="id,name,idBoard,idList")
        if card["idBoard"] != full_id:
            block("card is not on the InfoPad board")
    elif tool in CARD_READ | CARD_WRITE:
        block("cardId required")

    if tool == "move_card":
        if not target_list:
            block("move_card needs listId")
        current = get(f"/lists/{card['idList']}", fields="name")["name"]
        target = target_list["name"]
        for name in (current, target):
            if name.strip().lower() not in WORKFLOW:
                block(f"cards may only move between {sorted(WORKFLOW)}; "
                      f"'{card['name']}' is in '{current}', target '{target}' (Done is the owner's)")

    if tool == "add_card_to_list" and target_list and target_list["name"].strip().lower() == DONE:
        block("new cards are not created in Done")
    if tool in {"add_card_to_list", "add_list_to_board"} and MARK not in args.get("name", ""):
        block(f"name must contain {MARK}")
    if tool == "update_card_details" and "name" in args and MARK in card["name"] and MARK not in args["name"]:
        block(f"a {MARK} card must keep {MARK} in its name")

    sys.exit(0)


if __name__ == "__main__":
    main()
