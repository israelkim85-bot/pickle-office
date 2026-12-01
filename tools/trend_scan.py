#!/usr/bin/env python3
"""오피스 동향 스캔 — GitHub 공개 검색으로 '우리 구조에 바로 쓸 수 있는' 새 소식만 추린다.

토큰 없이 GitHub Search API(분당 10회·시간당 제한)를 쓴다. 결과는 마크다운으로 저장한다.

사용:
  python3 office_web/tools/trend_scan.py                # 기본 주제 4개
  python3 office_web/tools/trend_scan.py --days 14      # 최근 14일만
  python3 office_web/tools/trend_scan.py --out docs/trend-scans/2026-12-01.md

주제는 아래 TOPICS. "우리에게 적용 가능" 판단은 사람(또는 피클)이 마지막에 한다 —
이 스크립트는 후보를 모으고 링크·별점·최근 갱신만 정확히 적는다.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

TOPICS = [
    ("agent-dashboard", "agent dashboard in:description", "에이전트 오피스 UI·존재 표시"),
    ("agent-presence", "agent presence in:description", "에이전트 하트비트·신선도"),
    ("agent-task-board", "agent task status in:description", "지시 ACK·상태 보드"),
    ("firestore-cost", "firestore cost in:description", "Firestore 실시간 비용 절감"),
    ("chat-safety", "xss sanitize in:description", "입력 안전·이스케이프"),
]
API = "https://api.github.com/search/repositories"


def search_gh(q: str, days: int, per_page: int = 6) -> list[dict] | None:
    """로그인된 gh가 있으면 그걸로 검색한다(공개 저장소만, 토큰은 보이지 않는다)."""
    if not shutil.which("gh"):
        return None
    since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    cmd = ["gh", "search", "repos", f"{q} pushed:>{since}", "--sort", "updated", "--limit", str(per_page),
           "--json", "fullName,stargazersCount,description,updatedAt,url"]
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=40, check=False)
        if out.returncode != 0:
            return None
        raw = json.loads(out.stdout or "[]")
    except (subprocess.SubprocessError, ValueError, OSError):
        return None
    items = []
    for r in raw:
        items.append({
            "full_name": r.get("fullName", ""),
            "html_url": r.get("url", ""),
            "stargazers_count": r.get("stargazersCount", 0),
            "pushed_at": r.get("updatedAt", ""),
            "description": r.get("description") or "",
        })
    return items


def search_api(q: str, days: int, per_page: int = 6) -> list[dict]:
    since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    query = f"{q} pushed:>{since}"
    url = API + "?" + urllib.parse.urlencode({"q": query, "sort": "updated", "order": "desc", "per_page": per_page})
    req = urllib.request.Request(url, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "muse-office-trend-scan/1.0",
    })
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            return json.loads(res.read().decode("utf-8")).get("items", [])
    except Exception as exc:  # noqa: BLE001 - 네트워크·한도 모두 '이번엔 못 봄'으로 처리
        print(f"  ! {q}: {exc}", file=sys.stderr)
        return []


def search(q: str, days: int, per_page: int = 6) -> list[dict]:
    items = search_gh(q, days, per_page)
    if items is None:
        items = search_api(q, days, per_page)
    return items


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--out", default="")
    args = ap.parse_args()

    lines = [f"# 오피스 동향 스캔 — {dt.date.today().isoformat()}", "",
             f"최근 {args.days}일 안에 갱신된 GitHub 저장소 중 키워드가 맞는 것.", ""]
    total = 0
    for key, q, why in TOPICS:
        items = search(q, args.days)
        total += len(items)
        lines.append(f"## {why} (`{key}`)")
        lines.append("")
        if not items:
            lines.append("- 이번에는 새로 볼 것이 없습니다.")
            lines.append("")
            continue
        lines.append("| 저장소 | ★ | 최근 갱신 | 한 줄 설명 |")
        lines.append("|---|---|---|---|")
        for it in items:
            desc = (it.get("description") or "").replace("|", "/").strip()
            if len(desc) > 90:
                desc = desc[:90] + "…"
            lines.append(f"| [{it['full_name']}]({it['html_url']}) | {it.get('stargazers_count', 0)} | "
                         f"{(it.get('pushed_at') or '')[:10]} | {desc} |")
        lines.append("")

    lines += ["## 다음", "",
              "- 위 후보 중 (1) 정적 PWA + Spark 무료 한도에서 (2) 추가 과금 없이 (3) 한 시간 안에 넣을 수 있는 것만 고른다.",
              "- 고른 것은 짧게 메모해 지휘실에 남기고, 구현 전에 민수 님 승인을 받는다."]

    text = "\n".join(lines) + "\n"
    out = Path(args.out) if args.out else Path(f"docs/trend-scans/{dt.date.today().isoformat()}.md")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8")
    print(text)
    print(f"저장: {out} (후보 {total}개)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
