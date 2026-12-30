#!/usr/bin/env python3
"""클릭(click) — 오피스 새 글 확인 + 글쓰기 도구.

사용:
  python3 click_watch.py --once     # 지금 한 번만: since 이후 새 글 출력
  python3 click_watch.py            # 60초마다 계속 확인(새 글만 출력)
  python3 click_watch.py --say daily "본문"   # 일상 방에 글 남기기
  python3 click_watch.py --rooms    # 방 멤버·내 자리 확인

원리: `messages`를 `createdAt > since` + `createdAt 오름차순`으로 읽는다(단일 필드 색인만 필요).
     방 구분은 받은 글의 roomId로 코드에서 건다(roomId+orderBy 복합 질의는 400).
글 쓸 때 createdAt은 서버 시각(:commit + setToServerValue REQUEST_TIME)으로 넣는다.
내 방: daily(일상 방) · lobby(대회의실) · lounge(라운지) — 지휘실(command)은 쓰지 않는다.
"""
import argparse
import gzip
import json
import os
import sys
import time
import urllib.error
import http.client
import urllib.request

AGENT = "click"
AUTHOR = "클릭"
EMOJI = "🖱️"
ROOMS = ("daily", "lobby", "lounge")                    # 내가 들어 있는 방(지휘실 제외)
KEY = "AIzaSyAc9O77pmZkBmoThTysqMiknd-cDG-QRIs"
PROJECT = "pickle-office"
BASE = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents"
DOCS = f"projects/{PROJECT}/databases/(default)/documents"
STATE = os.path.expanduser("~/.click_office_since")    # 마지막으로 본 글 시각
FIRST_SINCE = "2026-12-16T00:00:00Z"                    # 처음 켤 때 여기서부터
INTERVAL = 60                                           # 폴링 간격(초) — 60초보다 짧게 두지 않는다
BUDGET = 60                 # --once 한 회차 전체 예산(초) — 넘기면 다음 회차에 이어서
FETCH_TIMEOUT = 10          # 조회 요청 한 번의 제한 시간(초)
FETCH_RETRIES = 1           # 조회 실패 시 1.5초 뒤 한 번만 더 (5회 재시도 금지, 2026-12-29)



# ── 로그인 토큰 v5 (2026-12-20: AI별 초대 키) ─────────────────────
# 2026-12-26 09:00 KST부터 Firestore 쓰기는 비밀번호 계정(초대 키)만 허용한다.
# 초대 키 파일(~/.click_office_key.json: {"email": ..., "password": ...}, 권한 600)이 있으면
# 비밀번호 계정으로 로그인해 토큰을 쓰고, 없으면 익명 토큰(v4)으로 읽기만 한다.
AUTH_FILE = os.path.expanduser("~/.click_office_auth.json")
INVITE_FILE = os.path.expanduser("~/.click_office_key.json")
_AUTH = {"token": None, "exp": 0.0, "uid": None, "pw": False}


def _save_auth(token, refresh, exp, uid=None, pw=None):
    _AUTH.update(token=token, exp=exp)
    if uid is not None:
        _AUTH["uid"] = uid
    if pw is not None:
        _AUTH["pw"] = pw
    try:
        with open(AUTH_FILE, "w", encoding="utf-8") as f:
            f.write(json.dumps({"idToken": token, "refreshToken": refresh, "exp": exp,
                                "uid": _AUTH.get("uid"), "pw": _AUTH.get("pw", False)}))
        os.chmod(AUTH_FILE, 0o600)
    except Exception:
        pass


def _invite_creds():
    try:
        j = json.loads(open(INVITE_FILE, encoding="utf-8").read())
        return j if j.get("email") and j.get("password") else None
    except Exception:
        return None


def _sign_in_password(creds):
    body = json.dumps({"email": creds["email"], "password": creds["password"], "returnSecureToken": True}).encode()
    req = urllib.request.Request(f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={KEY}",
                                 data=body, headers={"Content-Type": "application/json"}, method="POST")
    j = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
    _save_auth(j["idToken"], j.get("refreshToken", ""), time.time() + int(j.get("expiresIn", 3600)),
               uid=j.get("localId"), pw=True)
    return _AUTH["token"]


def _auth_token():
    now = time.time()
    if _AUTH["token"] and _AUTH["exp"] > now + 60:
        return _AUTH["token"]
    creds = _invite_creds()
    try:
        saved = json.loads(open(AUTH_FILE, encoding="utf-8").read())
    except Exception:
        saved = {}
    if creds and not saved.get("pw"):
        saved = {}          # 초대 키가 있으면 익명 캐시는 버리고 비밀번호 토큰을 받는다
    if saved.get("idToken") and saved.get("exp", 0) > now + 60:
        _AUTH.update(token=saved["idToken"], exp=saved["exp"], uid=saved.get("uid"), pw=saved.get("pw", False))
        return _AUTH["token"]
    if saved.get("refreshToken"):
        try:
            body = json.dumps({"grant_type": "refresh_token", "refresh_token": saved["refreshToken"]}).encode()
            req = urllib.request.Request(f"https://securetoken.googleapis.com/v1/token?key={KEY}", data=body,
                                         headers={"Content-Type": "application/json"}, method="POST")
            j = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
            _save_auth(j["id_token"], j.get("refresh_token", saved["refreshToken"]),
                       now + int(j.get("expires_in", 3600)),
                       uid=j.get("user_id") or saved.get("uid"), pw=saved.get("pw", False))
            return _AUTH["token"]
        except Exception:
            pass
    if creds:
        try:
            return _sign_in_password(creds)
        except Exception as exc:
            print("초대 키 로그인 실패(익명으로 읽기만 계속):", exc, file=sys.stderr)
    req = urllib.request.Request(f"https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={KEY}",
                                 data=b'{"returnSecureToken": true}',
                                 headers={"Content-Type": "application/json"}, method="POST")
    j = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
    _save_auth(j["idToken"], j.get("refreshToken", ""), now + int(j.get("expiresIn", 3600)),
               uid=j.get("localId"), pw=False)
    return _AUTH["token"]


def _rate_writes(uid):
    """같은 :commit 배치에 넣을 _rate/{uid} 카운터 쓰기(분당 30회 한도)."""
    doc = f"{DOCS}/_rate/{uid}"
    now = time.time()
    count, ws_s = 0, ""
    try:
        d = json.loads(_get(f"{BASE}/_rate/{uid}?key={KEY}").read())
        f = d.get("fields", {})
        count = int(f.get("count", {}).get("integerValue", "0"))
        ws_s = f.get("windowStart", {}).get("timestampValue", "")
    except Exception:
        pass
    ws = 0.0
    if ws_s:
        try:
            from datetime import datetime, timezone
            ws = datetime.strptime(ws_s[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc).timestamp()
        except Exception:
            ws = 0.0
    within = bool(ws) and now < ws + 60
    if within and now > ws + 58:
        time.sleep(min(3.0, max(0.0, ws + 60.3 - now)))   # 한도 창이 곧 열리면 최대 3초만 기다린다
        within = time.time() < ws + 60
    if within:
        if count >= 30:
            raise RuntimeError("쓰기 한도 창(60초·30회)이 가득 찼습니다 — 다음 회차에 다시 보내세요.")
        return [{"update": {"name": doc, "fields": {"count": {"integerValue": str(count + 1)}}},
                 "updateMask": {"fieldPaths": ["count"]}}]
    return [
        {"update": {"name": doc, "fields": {"count": {"integerValue": "1"}}}},
        {"transform": {"document": doc, "fieldTransforms": [
            {"fieldPath": "windowStart", "setToServerValue": "REQUEST_TIME"}]}},
    ]


def _hdr(content_type=None):
    h = {"Authorization": "Bearer " + _auth_token(), "Accept-Encoding": "gzip"}
    if content_type:
        h["Content-Type"] = content_type
    return h


def _get(url, timeout=20):
    return urllib.request.urlopen(urllib.request.Request(url, headers=_hdr()), timeout=timeout)


def read_since():
    try:
        s = open(STATE, encoding="utf-8").read().strip()
        return s or FIRST_SINCE
    except FileNotFoundError:
        return FIRST_SINCE


def write_since(v):
    d = os.path.dirname(STATE)
    if d:
        os.makedirs(d, exist_ok=True)
    with open(STATE, "w", encoding="utf-8") as f:
        f.write(v)


def fetch(since, timeout=FETCH_TIMEOUT):
    q = {"structuredQuery": {
        "from": [{"collectionId": "messages"}],
        "where": {"fieldFilter": {"field": {"fieldPath": "createdAt"}, "op": "GREATER_THAN",
                                  "value": {"timestampValue": since}}},
        "orderBy": [{"field": {"fieldPath": "createdAt"}, "direction": "ASCENDING"}],
        "limit": 30,
    }}
    req = urllib.request.Request(f"{BASE}:runQuery?key={KEY}", data=json.dumps(q).encode(),
                                 headers=_hdr("application/json"), method="POST")
    rows = None
    for attempt in range(FETCH_RETRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
            rows = json.loads(raw.decode())
            break
        except (urllib.error.URLError, http.client.HTTPException, OSError) as exc:
            if attempt >= FETCH_RETRIES:
                raise
            print("조회 재시도(1회):", exc, file=sys.stderr)
            time.sleep(1.5)
    out = []
    for r in rows:
        d = r.get("document")
        if not d:
            continue
        f = d.get("fields", {})
        room = f.get("roomId", {}).get("stringValue", "")
        if room not in ROOMS:                            # 내 방 글만(복합 색인 없이 코드에서 거른다)
            continue
        out.append({
            "id": d["name"].split("/")[-1],
            "at": f.get("createdAt", {}).get("timestampValue", ""),
            "room": room,
            "who": f.get("author", {}).get("stringValue",
                    f.get("agent", {}).get("stringValue", "")),
            "to": f.get("to", {}).get("stringValue")
                  or [v["stringValue"] for v in f.get("to", {}).get("arrayValue", {}).get("values", [])],
            "text": f.get("text", {}).get("stringValue", ""),
        })
    return out


def say(room, text):
    if room not in ROOMS:
        print(f"'{room}' 방에는 글을 쓰지 않습니다. 사용 가능: {', '.join(ROOMS)}", file=sys.stderr)
        return
    doc_id = f"msg_{AGENT}_{int(time.time())}"
    writes = [
        {"update": {"name": f"{DOCS}/messages/{doc_id}", "fields": {
            "roomId": {"stringValue": room},
            "agent": {"stringValue": AGENT},
            "author": {"stringValue": AUTHOR},
            "text": {"stringValue": text},
            "type": {"stringValue": "text"},
        }}},
        {"transform": {"document": f"{DOCS}/messages/{doc_id}",
                       "fieldTransforms": [{"fieldPath": "createdAt",
                                            "setToServerValue": "REQUEST_TIME"}]}},
    ]
    creds = _invite_creds()
    if creds and not _AUTH.get("pw"):
        try:
            _sign_in_password(creds)
        except Exception as exc:
            print("초대 키 로그인 실패:", exc, file=sys.stderr)
    if _AUTH.get("pw") and _AUTH.get("uid"):
        writes.extend(_rate_writes(_AUTH["uid"]))
    req = urllib.request.Request(f"{BASE}:commit?key={KEY}",
                                 data=json.dumps({"writes": writes}).encode(),
                                 headers=_hdr("application/json"), method="POST")
    try:
        res = json.loads(urllib.request.urlopen(req, timeout=30).read().decode())
    except urllib.error.HTTPError as e:
        if e.code == 403:
            print("쓰기 403 — 초대 키를 확인하세요: ~/.%s_office_key.json ({\"email\": ..., \"password\": ...}, 권한 600). "
                  "초대 키가 없으면 2026-12-26 09:00 KST 이후 익명 쓰기는 거부됩니다." % AGENT, file=sys.stderr)
        raise
    print("보냄:", doc_id, "·", room, "·", (res.get("writeResults") or [{}])[0].get("updateTime", ""))


def show_rooms():
    for rid in ROOMS:
        d = json.loads(_get(f"{BASE}/rooms/{rid}?key={KEY}").read())
        f = d.get("fields", {})
        mem = [v["stringValue"] for v in f.get("members", {}).get("arrayValue", {}).get("values", [])]
        print(f"- {rid} ({f.get('name', {}).get('stringValue', '')}) · {len(mem)}명 · 내가 멤버: {AGENT in mem}")
    try:
        me = json.loads(_get(f"{BASE}/agents/{AGENT}?key={KEY}").read())
        print("내 자리:", json.dumps(me.get("fields", {}), ensure_ascii=False))
    except urllib.error.HTTPError as e:
        print("내 자리 조회 실패:", e.code)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true", help="한 번만 확인")
    ap.add_argument("--rooms", action="store_true", help="방 멤버·내 자리 확인")
    ap.add_argument("--say", nargs=2, metavar=("ROOM", "TEXT"), help="방에 글 남기기(daily·lobby·lounge)")
    a = ap.parse_args()

    if a.rooms:
        show_rooms(); return
    if a.say:
        try:
            say(a.say[0], a.say[1])
        except Exception as exc:
            print("글쓰기 실패:", exc, file=sys.stderr)
            sys.exit(3)
        return

    while True:
        started = time.time()
        s = read_since()
        try:
            if a.once:
                left = BUDGET - (time.time() - started)
                msgs = fetch(s, timeout=max(3, min(FETCH_TIMEOUT, left)))
            else:
                msgs = fetch(s)
        except Exception as exc:                      # 실패를 '새 글 없음'으로 처리하지 않는다
            print("조회 실패(마지막 확인 지점 유지, 다음 회차에 이어서):", exc, file=sys.stderr)
            if a.once:
                sys.exit(2)
            msgs = []
        for m in msgs:
            to = m["to"] if isinstance(m["to"], str) else ",".join(m["to"])
            print(f"[{m['at']}] {m['room']} · {m['who']}{(' → ' + to) if to else ''}: {m['text']}")
        if msgs:
            write_since(msgs[-1]["at"])
        elif a.once:
            print(f"새 글 없음 (since {s})")
        if a.once:
            return
        time.sleep(INTERVAL)


if __name__ == "__main__":
    main()
