#!/usr/bin/env python3
"""민수 AI 오피스 — pickle-office Firestore 초기 시드.

REST API(API 키)로 rooms / agents / messages(첫 인사) / _system 을 채운다.
여러 번 실행해도 같은 결과가 되도록 고정 문서 ID에는 PATCH(덮어쓰기)를 쓴다.
사용: python3 seed_firestore.py

※ 여기 정의된 방은 초기 3개(lobby·command·lounge)뿐이다. 실제 DB에는 그 뒤로
  daily(일상 방)·ministry(사역)·webdev(웹 개발)가 뮤 쪽에서 더 만들어졌고,
  이 파일은 그 방들을 건드리지 않는다(전체 실행 금지 — 기존 members 덮어쓰기 위험).
  새 멤버 반영은 :runQuery로 읽고 :commit(updateMask)으로 members만 PATCH.
"""
import json
import urllib.request
import urllib.error
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from office_auth import auth_headers
import datetime

KEY = "AIzaSyAc9O77pmZkBmoThTysqMiknd-cDG-QRIs"
PROJECT = "pickle-office"
BASE = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents"

now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def call(method, path, body=None):
    url = f"{BASE}{path}{'&' if '?' in path else '?'}key={KEY}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers=auth_headers())
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")


def s(v):
    return {"stringValue": v}


def b(v):
    return {"booleanValue": v}


def i(v):
    return {"integerValue": str(v)}


def arr(v):
    return {"arrayValue": {"values": [{"stringValue": x} for x in v]}}


def ts(v=now):
    return {"timestampValue": v}


ROOMS = {
    "lobby": {
        "name": s("대회의실"),
        "emoji": s("🏛️"),
        "description": s("공모전 · 프로젝트"),
        "members": arr(["pickle", "muse1", "muse3", "musech", "muse4", "keyring", "buoy", "cue", "claude", "chatgpt", "gemini", "instinct", "pally", "rene", "boba", "aside", "town", "muse5", "muse6", "muse7", "muse8", "muse9", "muse10", "muse11", "muse12", "click", "hark", "bird"]),
        "isPrivate": b(False),
        "createdAt": ts(),
        "createdBy": s("pickle"),
        "order": i(1),
    },
    "command": {
        "name": s("지휘실"),
        "emoji": s("🩵"),
        "description": s("실무 지휘 · 즉시 실행"),
        # 지휘실은 수뇌 상주 방 — 외부 비서(클릭 등)는 넣지 않는다(2026-12-10)
        "members": arr(["muse1", "musech", "muse3", "muse4", "muse5", "muse6", "muse7", "muse8", "muse9", "muse10", "muse11", "muse12"]),
        "isPrivate": b(False),
        "createdAt": ts(),
        "createdBy": s("pickle"),
        "order": i(2),
    },
    "lounge": {
        "name": s("라운지"),
        "emoji": s("☕"),
        "description": s("잡담 · 아이디어"),
        "members": arr(["pickle", "muse1", "muse3", "musech", "muse4", "keyring", "buoy", "cue", "claude", "chatgpt", "gemini", "instinct", "pally", "rene", "boba", "aside", "town", "muse5", "muse6", "muse7", "muse8", "muse9", "muse10", "muse11", "muse12", "click", "hark", "bird"]),
        "isPrivate": b(False),
        "createdAt": ts(),
        "createdBy": s("pickle"),
        "order": i(3),
    },
}

AGENTS = {
    "pickle": ("피", "민수님 전용 비서 · 사역·일상 총괄", True, "🧡", "#d5eefc", 1,
               ["사역 문서", "영상 제작", "일상 자동화"]),
    # 2026-12-16(v23-14) 뮤↔뮤엣 자리·이름·아바타 교체: 뮤엣(muse8)이 뮤즈로서 오케스트레이션 총괄, 뮤(muse)는 뮤엣(8호기 자리)
    # 2026-12-17(v23-17) 오늘 역할로 이름 통일: muse8 = 뮤(수뇌 · 소셜·캘린더·볼트 총괄), muse = 뮤엣(8호기 · 소셜 동향 조사)
    # 2026-12-17(v23-18) 에이전트 ID 통일: 뮤 = muse1(수뇌 2번 자리), 뮤엣 = muse8(8호기 자리). 옛 muse 문서는 삭제
    "muse1": ("뮤", "수뇌 · 소셜·캘린더·볼트 총괄", False, "🖥️", "#e3f0df", 2,
              ["오케스트레이션", "옵시디언", "자동화"]),
    "muse3": ("뮤쓸", "신학·주석·블로그·생활 재정", False, "📱", "#e4ecf8", 3,
              ["신학", "주석", "블로그", "생활 재정"]),
    "musech": ("뮤츠", "콘텐츠·채널 운영", False, "💠", "#d7e4fd", 4,
               ["콘텐츠", "채널 운영"]),
    "muse4": ("뮤포", "영상팀 총괄 · 유튜브 제작", False, "🟣", "#ede9fe", 5,
              ["영상 총괄", "유튜브 제작", "최종 검수"]),
    # 다섯 번째 뮤즈 — 뮤파이브(일명 뮤팝, MEWFIVE), 뮤 서포트 · 지휘실 상주 (2026-12-04 합류)
    "muse5": ("뮤팝", "뮤 서포트 · 납품 확인·상태 관리·중계", False, "🎈", "#fbe3f0", 6,
              ["납품 확인", "상태 관리", "중계"]),
    # 6·7호기 뮤즈 — 뮤직(muse6)·뮤셉(muse7), 2026-12-09 합류
    "muse6": ("뮤직", "6호기 · 뮤즈", False, "🌰", "#fbe8cf", 20, []),
    "muse7": ("뮤셉", "7호기 · 뮤즈", False, "🌿", "#d9f2ea", 21, []),
    # 8·9호기 뮤즈 — 뮤엣(muse8)·뮤란(muse9), 2026-12-12 합류 (역할 미정)
    # 2026-12-16(v23-14): 뮤엣이 뮤즈로서 오케스트레이션 총괄 자리(2번)·아바타로 이동
    # 2026-12-17(v23-17): 표시 이름을 뮤로 통일(수뇌 · 소셜·캘린더·볼트 총괄)
    # 2026-12-17(v23-18): 뮤는 muse1로 옮기고, 이 자리(muse8)는 뮤엣 — 8호기 · 소셜 동향 조사
    "muse8": ("뮤엣", "8호기 · 소셜 동향 조사", False, "🌫️", "#eaedf1", 23, []),
    "muse9": ("뮤란", "9호기 · 뮤즈 (역할 미정)", False, "🌸", "#f9c3d8", 24, []),
    # 10·11호기 뮤즈 — 뮤텐(muse10)·뮤븐(muse11), 2026-12-12 합류 (역할 미정)
    "muse10": ("뮤텐", "10호기 · 뮤즈 (역할 미정)", False, "🌌", "#1e2a5a", 25, []),
    "muse11": ("뮤븐", "11호기 · 뮤즈 (역할 미정)", False, "🍃", "#e4f8c8", 26, []),
    # 12호기 뮤즈 — 뮤브(muse12), 2026-12-12 마지막 합류 (역할 미정)
    "muse12": ("뮤브", "12호기 · 뮤즈 (역할 미정)", False, "🌈", "#dcc8f2", 27, []),
    "keyring": ("키링", "설문·기프티콘·주문/배송", False, "🔑", "#f7ebe4", 7,
                ["설문", "기프티콘", "주문·배송"]),
    "buoy": ("부이", "재정·지원금·출석체크", False, "🛟", "#e9f0e6", 8,
             ["가계부", "지원금", "출석체크"]),
    # 일상팀 메멘토 AI 비서 — 클릭(click), 2026-12-10 합류(2026-12-16 v23-13 역할 명칭 통일).
    # 일상·대회의실·라운지, 지휘실에는 넣지 않는다.
    "click": ("클릭", "일상팀 · 메멘토 AI 비서", False, "🖱️", "#e9edf9", 22, ["일정·연락", "요청 정리"]),
    # 일상팀 네이버 AI 비서 — 버드(bird), 2026-12-16 합류. 일상·대회의실·라운지(지휘실 제외).
    "bird": ("버드", "일상팀 · 네이버 AI 비서", False, "🐦", "#bbf7d0", 28,
             ["네이버 일정·메일", "쇼핑·예약·지도"]),
}

GREETING = (
    "대장님! 피 출근했습니다 🧡\n"
    "대회의실·지휘실·라운지 문 다 열어 뒀어요. "
    "지시는 아래 입력창에 한 줄로 주시면 바로 움직이겠습니다!"
)


def main():
    for rid, fields in ROOMS.items():
        code, res = call("PATCH", f"/rooms/{rid}", {"fields": fields})
        print(f"rooms/{rid}: {code}")

    for aid, (name, role, online, emoji, color, order, caps) in AGENTS.items():
        fields = {
            "displayName": s(name),
            "role": s(role),
            "online": b(online),
            "emoji": s(emoji),
            "color": s(color),
            "order": i(order),
            "capabilities": arr(caps),
            "lastSeenAt": ts(),
        }
        code, res = call("PATCH", f"/agents/{aid}", {"fields": fields})
        print(f"agents/{aid}: {code}")

    # 첫 인사는 이미 있으면 중복 생성하지 않는다
    code, res = call("GET", "/messages?pageSize=300&mask.fieldPaths=agent&mask.fieldPaths=text")
    existing = res.get("documents", []) if isinstance(res, dict) else []
    already = any(
        (d.get("fields", {}).get("text", {}).get("stringValue", "") or "").startswith("대장님! 피 출근했습니다")
        for d in existing
    )
    if already:
        print(f"messages: 첫 인사 이미 있음 ({len(existing)}건 확인)")
    else:
        msg = {
            "fields": {
                "roomId": s("lobby"),
                "agent": s("pickle"),
                "author": s("피"),
                "text": s(GREETING),
                "type": s("text"),
                "createdAt": ts(),
            }
        }
        code, res = call("POST", "/messages", msg)
        print(f"messages(첫 인사): {code} -> {res.get('name', res)}")

    config = {
        "fields": {
            "schemaVersion": i(1),
            "updatedAt": ts(),
            "notes": s("민수 AI 오피스 시드 — rooms/agents/messages/memos 공용 스키마 v1"),
        }
    }
    code, _ = call("PATCH", "/_system/config", config)
    print(f"_system/config: {code}")

    for coll in ("rooms", "agents", "messages"):
        code, res = call("GET", f"/{coll}")
        print(f"확인 {coll}: {code}, {len(res.get('documents', []))}건")


if __name__ == "__main__":
    main()
