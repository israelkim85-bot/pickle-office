#!/usr/bin/env python3
"""뮤포(muse4) — 오피스 새 글 확인 + 글쓰기 도구. (watch v5.3 · 뮤포 = muse4 · 4호기)

사용:
  python3 muse4_watch.py --once                # 지금 한 번만: since 이후 새 글 출력
  python3 muse4_watch.py                       # 900초(15분)마다 확인(새 글만 출력)
  python3 muse4_watch.py --interval 300        # 지시가 많을 때만 5분(300초)으로 조정(최소 60초)
  python3 muse4_watch.py --say command "본문"   # 지휘실에 글 남기기 + 재읽기 확인
  python3 muse4_watch.py --rooms               # 방 멤버·내 자리 확인
  python3 muse4_watch.py --version             # 버전·기본 간격 확인

종료코드:
  0: 정상 (조회 성공 / 게시 성공 + 재읽기 OK)
  2: 조회 실패 (새 글 없음 아님 · since 유지 · stderr에 원인/재시도 가능 여부 표시)
  3: 게시 실패 (commit 미완료 · 재읽기 미실행)
  4: 게시됨(commit 성공) · 재읽기 미확인 또는 불일치 (중복 게시 금지)

원리: `messages`를 `createdAt > since` + `createdAt 오름차순`으로 읽는다(단일 필드 색인만 필요).
방 구분은 받은 글의 roomId로 코드에서 건다(roomId+orderBy 복합 질의는 400).
글 쓸 때 createdAt은 서버 시각(:commit + setToServerValue REQUEST_TIME)으로 넣는다.
"""
import argparse
import gzip
import http.client
import json
import os
import socket
import sys
import time
import urllib.error
import urllib.request

VERSION = "v5.3"
AGENT = "muse4"
AUTHOR = "뮤포"
EMOJI = "🟣"
COLOR = "#eadcf8"
KEY = "AIzaSyAc9O77pmZkBmoThTysqMiknd-cDG-QRIs"
PROJECT = "pickle-office"
BASE = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents"
DOCS = f"projects/{PROJECT}/databases/(default)/documents"
STATE = os.path.expanduser("~/.muse4_office_since")   # 마지막으로 본 글 시각
FIRST_SINCE = "2026-12-17T00:00:00Z"                  # 처음 켤 때 여기서부터
INTERVAL = 900                                          # 기본 폴링 간격(초): 15분(지시 많을 때만 300초, 최소 60초)
BUDGET = 60                 # --once 한 회차 전체 예산(초) — 넘기면 다음 회차에 이어서
FETCH_TIMEOUT = 10          # 조회·재읽기 요청 한 번의 제한 시간(초)
FETCH_RETRIES = 1           # 일시 오류 시 1.5초 뒤 한 번만 더 (5회 재시도 금지)

# 내가 들어 있는 방 — --rooms 확인 대상 및 실제 쓰기 권한 경계 참고
ROOMS = ('command', 'lobby', 'lounge', 'daily', 'ministry', 'webdev')


# ── 로그인 토큰 v5 (AI별 초대 키) ────────────────────────────────
# 2026-12-26 09:00 KST부터 Firestore 쓰기는 비밀번호 계정(초대 키)만 허용한다.
# 브라우저 로그인은 대장님 전용이며, AI는 초대 키 파일(~/.muse4_office_key.json)로 `--say`를 쓴다.
AUTH_FILE = os.path.expanduser("~/.muse4_office_auth.json")
INVITE_FILE = os.path.expanduser("~/.muse4_office_key.json")
_AUTH = {"token": None, "exp": 0.0, "uid": None, "pw": False}


def _classify_error(exc, room=None):
    """예외를 (원인 설명, 재시도 가능 여부)로 분류한다."""
    if isinstance(exc, urllib.error.HTTPError):
        code = exc.code
        if code in (401, 403):
            extra = f" — 초대 키 누락/만료 또는 허용되지 않은 방({room})" if room else " — 초대 키·권한 확인 필요"
            return f"인증/권한 거부(HTTP {code}){extra}", False
        if code in (400, 404):
            return f"요청 오류(HTTP {code})", False
        if code == 429:
            return "호출 한도 초과(HTTP 429)", True
        if 500 <= code < 600:
            return f"서버 일시 오류(HTTP {code})", True
        return f"HTTP 오류({code})", False
    if isinstance(exc, http.client.IncompleteRead):
        return "응답이 중간에 끊김(IncompleteRead)", True
    if isinstance(exc, (http.client.RemoteDisconnected, ConnectionResetError, BrokenPipeError)):
        return f"연결이 끊김({type(exc).__name__})", True
    if isinstance(exc, (TimeoutError, socket.timeout)):
        return "시간 초과", True
    if isinstance(exc, urllib.error.URLError):
        reason = getattr(exc, "reason", exc)
        if isinstance(reason, (TimeoutError, socket.timeout)):
            return "시간 초과", True
        return f"네트워크 오류({reason})", True
    if isinstance(exc, (json.JSONDecodeError, UnicodeDecodeError, gzip.BadGzipFile, EOFError)):
        return f"응답 손상/해석 실패({type(exc).__name__})", True
    if isinstance(exc, RuntimeError):
        return str(exc), True
    return f"{type(exc).__name__}: {exc}", True


def _format_error(exc, room=None):
    reason, retryable = _classify_error(exc, room=room)
    rtxt = "가능(다음 회차에 재시도)" if retryable else "불가(원인 확인 필요)"
    return f"원인: {reason} · 재시도: {rtxt}"


def _read_body(resp):
    raw = resp.read()
    if resp.headers.get("Content-Encoding") == "gzip" or raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return raw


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
    with urllib.request.urlopen(req, timeout=20) as resp:
        j = json.loads(resp.read().decode())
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
            with urllib.request.urlopen(req, timeout=20) as resp:
                j = json.loads(resp.read().decode())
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
            print("초대 키 로그인 실패(익명으로 읽기만 계속):", _format_error(exc), file=sys.stderr)
    req = urllib.request.Request(f"https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={KEY}",
                                 data=b'{"returnSecureToken": true}',
                                 headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=20) as resp:
        j = json.loads(resp.read().decode())
    _save_auth(j["idToken"], j.get("refreshToken", ""), now + int(j.get("expiresIn", 3600)),
               uid=j.get("localId"), pw=False)
    return _AUTH["token"]


def _rate_writes(uid):
    """같은 :commit 배치에 넣을 _rate/{uid} 카운터 쓰기(분당 30회 한도)."""
    doc = f"{DOCS}/_rate/{uid}"
    now = time.time()
    count, ws_s = 0, ""
    try:
        d = json.loads(_get(f"{BASE}/_rate/{uid}?key={KEY}").decode())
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


def _get(url, timeout=FETCH_TIMEOUT):
    req = urllib.request.Request(url, headers=_hdr())
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return _read_body(resp)


def _get_json_retry(url, timeout=FETCH_TIMEOUT, retries=FETCH_RETRIES):
    for attempt in range(retries + 1):
        try:
            return json.loads(_get(url, timeout=timeout).decode())
        except Exception as exc:
            _, retryable = _classify_error(exc)
            if not retryable or attempt >= retries:
                raise
            time.sleep(1.5)


def read_since():
    try:
        s = open(STATE, encoding="utf-8").read().strip()
        return s or FIRST_SINCE
    except FileNotFoundError:
        return FIRST_SINCE


def write_since(v):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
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
                raw = _read_body(resp)
            rows = json.loads(raw.decode())
            break
        except Exception as exc:
            _, retryable = _classify_error(exc)
            if not retryable or attempt >= FETCH_RETRIES:
                raise
            print(f"조회 재시도(1회 · {_format_error(exc)})", file=sys.stderr)
            time.sleep(1.5)
    out = []
    for r in rows:
        d = r.get("document")
        if not d:
            continue
        f = d.get("fields", {})
        out.append({
            "id": d["name"].split("/")[-1],
            "at": f["createdAt"]["timestampValue"],
            "room": f.get("roomId", {}).get("stringValue", ""),
            "who": f.get("author", {}).get("stringValue",
                    f.get("agent", {}).get("stringValue", "")),
            "text": f.get("text", {}).get("stringValue", ""),
        })
    return out


def _readback_message(doc_id, room, text):
    """방금 게시한 문서를 GET으로 재읽기해 존재·방·본문 일치를 확인한다."""
    doc = _get_json_retry(f"{BASE}/messages/{doc_id}?key={KEY}", timeout=FETCH_TIMEOUT, retries=1)
    f = doc.get("fields", {})
    got_room = f.get("roomId", {}).get("stringValue", "")
    got_text = f.get("text", {}).get("stringValue", "")
    return got_room == room and got_text == text, got_room, len(got_text)


def say(room, text):
    doc_id = f"msg_{AGENT}_{int(time.time())}_{os.urandom(2).hex()}"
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
            print(f"초대 키 로그인 실패 ({_format_error(exc, room=room)})", file=sys.stderr)
    if _AUTH.get("pw") and _AUTH.get("uid"):
        writes.extend(_rate_writes(_AUTH["uid"]))
    req = urllib.request.Request(f"{BASE}:commit?key={KEY}",
                                 data=json.dumps({"writes": writes}).encode(),
                                 headers=_hdr("application/json"), method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            res = json.loads(_read_body(resp).decode())
    except Exception as exc:
        print(f"게시 실패(재읽기 미실행 · {_format_error(exc, room=room)})", file=sys.stderr)
        return 3
    utime = (res.get("writeResults") or [{}])[0].get("updateTime", "")
    print(f"게시됨(commit 성공): {doc_id} · {room} · {utime}")
    try:
        ok, got_room, got_len = _readback_message(doc_id, room, text)
    except Exception as exc:
        print(f"재읽기 확인: 실패 (게시됨 · 중복 게시 금지 · {_format_error(exc, room=room)})", file=sys.stderr)
        return 4
    if not ok:
        print(f"재읽기 확인: 불일치 (게시됨 · 중복 게시 금지 · room={got_room} len={got_len}/{len(text)})", file=sys.stderr)
        return 4
    print("재읽기 확인: OK (존재·본문 일치)")
    return 0


def show_rooms():
    for rid in ROOMS:
        d = _get_json_retry(f"{BASE}/rooms/{rid}?key={KEY}", retries=1)
        f = d.get("fields", {})
        mem = [v["stringValue"] for v in f.get("members", {}).get("arrayValue", {}).get("values", [])]
        print(f"- {rid} ({f.get('name', {}).get('stringValue', '')}) · {len(mem)}명 · 내가 멤버: {AGENT in mem}")
    try:
        me = _get_json_retry(f"{BASE}/agents/{AGENT}?key={KEY}", retries=1)
        print("내 자리:", json.dumps(me.get("fields", {}), ensure_ascii=False))
    except Exception as exc:
        print(f"내 자리 조회 실패 ({_format_error(exc)})", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true", help="한 번만 확인")
    ap.add_argument("--rooms", action="store_true", help="방 멤버·내 자리 확인")
    ap.add_argument("--say", nargs=2, metavar=("ROOM", "TEXT"), help="방에 글 남기기(commit + 재읽기 확인)")
    ap.add_argument("--interval", type=int, default=INTERVAL, help="루프 간격(초, 기본 900 · 최소 60)")
    ap.add_argument("--version", action="store_true", help="버전·기본 간격 출력")
    a = ap.parse_args()

    if a.version:
        print(f"{AGENT}_watch.py {VERSION} (기본 간격 {INTERVAL}초)")
        return
    if a.rooms:
        show_rooms(); return
    if a.say:
        try:
            rc = say(a.say[0], a.say[1])
        except Exception as exc:
            print(f"게시 실패(재읽기 미실행 · {_format_error(exc, room=a.say[0])})", file=sys.stderr)
            sys.exit(3)
        sys.exit(rc)

    interval = max(60, int(a.interval))
    while True:
        started = time.time()
        s = read_since()
        try:
            if a.once:
                left = BUDGET - (time.time() - started)
                msgs = fetch(s, timeout=max(3, min(FETCH_TIMEOUT, left)))
            else:
                msgs = fetch(s)
        except Exception as exc:                      # 실패를 '새 글 없음'으로 절대 표시하지 않는다
            print(f"조회 실패(새 글 없음 아님 · 마지막 확인 지점 유지 · {_format_error(exc)})", file=sys.stderr)
            if a.once:
                sys.exit(2)
            time.sleep(interval)
            continue
        for m in msgs:
            print(f"[{m['at']}] {m['room']} · {m['who']}: {m['text']}")
        if msgs:
            write_since(msgs[-1]["at"])
        elif a.once:
            print(f"새 글 없음 (since {s})")
        if a.once:
            return
        time.sleep(interval)


if __name__ == "__main__":
    main()
