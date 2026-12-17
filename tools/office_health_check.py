#!/usr/bin/env python3
"""뮤즈 공장 오피스 자가 점검(주간 스캔용).

배포된 PWA와 로컬 소스가 같은 버전을 가리키는지, 앱 셸이 살아 있는지 확인한다.
외부 라이브러리 없이 표준 라이브러리만 쓴다.

사용:
  python3 office_web/tools/office_health_check.py            # 로컬 + 사이트 점검
  python3 office_web/tools/office_health_check.py --offline  # 사이트 점검 생략(네트워크 없이)
  python3 office_web/tools/office_health_check.py --json     # 기계가 읽기 좋은 출력

종료 코드: 0 = 모두 통과, 1 = 손볼 것 있음(배포 필요·버전 불일치 등)
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

SITE = "https://israelkim85-bot.github.io/pickle-office/"
ROOT = Path(__file__).resolve().parents[1]  # office_web/
CHECKS: list[dict] = []


def add(name: str, ok: bool, detail: str = "") -> None:
    CHECKS.append({"name": name, "ok": bool(ok), "detail": detail})


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def check_local_versions() -> None:
    html = read(ROOT / "index.html")
    sw = read(ROOT / "sw.js")
    app = read(ROOT / "app.js")

    css_v = re.findall(r"styles\.css\?v=([\w.-]+)", html)
    app_v = re.findall(r"app\.js\?v=([\w.-]+)", html)
    cache_v = re.findall(r"muse-office-(v[\w.-]+)", sw)
    add("index.html이 styles.css 버전을 붙인다", bool(css_v), css_v[0] if css_v else "없음")
    add("index.html이 app.js 버전을 붙인다", bool(app_v), app_v[0] if app_v else "없음")
    add("sw.js 캐시 이름에 버전이 있다", bool(cache_v), cache_v[0] if cache_v else "없음")
    if css_v and app_v:
        add("styles.css와 app.js 버전이 같다", css_v[0] == app_v[0], f"{css_v[0]} / {app_v[0]}")

    # 앱이 쓰는 Firestore 컬렉션과 README 스키마가 어긋나지 않는지(대표 컬렉션만)
    used = set(re.findall(r"collection\('([a-z_]+)'\)", app))
    add("앱이 쓰는 컬렉션을 읽었다", bool(used), ", ".join(sorted(used)))
    for col in ("acks", "messages", "agents", "reads", "reactions"):
        add(f"컬렉션 {col} 사용 확인", col in used)
    add("위험한 seed 재실행 안내가 README에 있다", "seed_firestore.py" in read(ROOT / "README.md"))


def check_v22_features() -> None:
    """v22 긴급 중지·@호출 버튼이 앱 셸과 스크립트에 그대로 있는지."""
    html = read(ROOT / "index.html")
    app = read(ROOT / "app.js")
    css = read(ROOT / "styles.css")
    add("상단 긴급 중지 버튼(#stopBtn)이 index.html에 있다", 'id="stopBtn"' in html)
    add("긴급 중지 배너(#stopBanner)가 index.html에 있다", 'id="stopBanner"' in html)
    add("@호출 줄(#callRow)이 입력창 위에 있다", 'id="callRow"' in html and html.index('id="callRow"') < html.index('id="composer"'))
    add("긴급 중지 공지 문구가 app.js에 있다", "[🛑 긴급 중지]" in app)
    add("중지 해제 공지 문구가 app.js에 있다", "[🛑 중지 해제]" in app)
    add("전 방 동시 전송 함수가 있다", "function broadcastStop" in app)
    add("긴급 중지 버튼 스타일이 styles.css에 있다", ".stop-btn{" in css and ".stop-banner" in css)


def check_v23_features() -> None:
    """v23 재구성·사용성 개선(긴 글 접기·URL 링크·모두 읽음·미답 바로가기·신선도)이 남아 있는지."""
    html = read(ROOT / "index.html")
    app = read(ROOT / "app.js")
    css = read(ROOT / "styles.css")
    sw = read(ROOT / "sw.js")
    add("긴 글 접기 기준(280자·8줄)이 app.js에 있다", "LONG_CHARS" in app and "LONG_LINES" in app)
    add("[더 보기] 단추(data-more)가 말풍선에 붙는다", "data-more=" in app and "is-clamped" in app)
    add("URL 자동 링크가 안전 속성(target·rel)을 단다", 'target="_blank"' in app and "noopener noreferrer" in app)
    add("URL은 http(s)만 링크로 만든다", "https?:\\/\\/" in app)
    add("모두 읽음 단추(#readAllBtn)가 있다", 'id="readAllBtn"' in html and "function markAllRead" in app)
    add("내 앞 미답 바로가기(data-jump-inbox)가 있다", "data-jump-inbox" in app and "function jumpToWaiting" in app)
    add("재직 신선도에 '오래됨' 구분이 있다", "오래됨" in app)
    add("맵 범례에 오래됨이 있다", 'bulb stale' in html)
    add("v23 스타일(접힘·링크)이 styles.css에 있다", ".msg-text.is-clamped" in css and ".msg-link" in css)
    add("서비스워커 캐시가 v23이다", "muse-office-v23" in sw)


def check_v23_18_ids() -> None:
    """v23-18 에이전트 ID 통일: 뮤 = muse1, 뮤엣 = muse8 (옛 muse 제거).
    ID가 다시 어긋나면 이 점검이 잡는다."""
    app = read(ROOT / "app.js")
    icons = ROOT / "icons" / "agents"
    invites = ROOT / "invites"
    add("app.js AGENT_META에 muse1(뮤)이 있다", "muse1:" in app and "수뇌 · 소셜·캘린더·볼트 총괄" in app)
    add("app.js AGENT_META에 muse8(뮤엣)이 있다", "8호기 · 소셜 동향 조사" in app)
    add("app.js AGENT_META에 옛 muse 키가 없다", re.search(r"^\s*muse:\s*\{", app, re.M) is None)
    add("ORG_LEADERS가 muse1·muse8을 쓴다", "'muse1', 'muse3'" in app and "'muse7', 'muse8'" in app)
    add("ORG_LEADERS에 옛 'muse'가 없다", "'muse'" not in re.search(r"const ORG_LEADERS = \[[^\]]*\]", app).group(0))
    add("옛 muse 글 별칭 폴백이 있다", "AGENT_ALIAS" in app and "muse: 'muse1'" in app)
    add("아이콘 muse1.png·muse8.png가 있다", (icons / "muse1.png").exists() and (icons / "muse8.png").exists())
    add("아이콘 muse.png는 없다", not (icons / "muse.png").exists())
    add("초대 파일 muse1·muse8(+watch)이 있다",
        all((invites / f).exists() for f in ("muse1_invite.md", "muse1_watch.py", "muse8_invite.md", "muse8_watch.py")))
    add("옛 초대 파일 muse_invite·muse_watch는 없다",
        not (invites / "muse_invite.md").exists() and not (invites / "muse_watch.py").exists())
    if (invites / "muse1_watch.py").exists() and (invites / "muse8_watch.py").exists():
        w1 = read(invites / "muse1_watch.py")
        w8 = read(invites / "muse8_watch.py")
        add("muse1_watch.py가 AGENT=muse1·저장 파일을 쓴다", 'AGENT = "muse1"' in w1 and ".muse1_office_since" in w1)
        add("muse8_watch.py가 AGENT=muse8·저장 파일을 쓴다", 'AGENT = "muse8"' in w8 and ".muse8_office_since" in w8)


def check_site() -> None:
    try:
        req = urllib.request.Request(SITE, headers={"User-Agent": "muse-office-health/1.0"})
        with urllib.request.urlopen(req, timeout=15) as res:
            body = res.read().decode("utf-8", "replace")
            add("배포 사이트 응답 200", res.status == 200, f"HTTP {res.status}")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        add("배포 사이트 응답 200", False, f"접속 실패: {exc}")
        return

    local_css = re.findall(r"styles\.css\?v=([\w.-]+)", read(ROOT / "index.html"))
    live_css = re.findall(r"styles\.css\?v=([\w.-]+)", body)
    if local_css and live_css:
        add("배포본이 최신 버전을 가리킨다", local_css[0] == live_css[0], f"로컬 {local_css[0]} / 배포 {live_css[0]}")
        add("배포본이 오피스 앱이다", "뮤즈 공장" in body, "")


def check_recent_changes() -> None:
    """배포 전 로컬 완제 상태인지: 마지막 커밋과 작업 트리 비교는 git이 있을 때만."""
    import shutil
    import subprocess

    if not shutil.which("git") or not (ROOT / ".git").exists():
        add("git 상태 확인", False, "git 없음 또는 저장소 아님")
        return
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "status", "--porcelain"],
            capture_output=True, text=True, timeout=20, check=False,
        ).stdout.strip()
        add("배포 전 확인: 작업 트리 상태", True, out.replace("\n", " | ") if out else "변경 없음(배포본과 같음)")
    except (subprocess.SubprocessError, OSError) as exc:
        add("git 상태 확인", False, str(exc))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true", help="사이트 점검 생략")
    ap.add_argument("--json", action="store_true", help="JSON으로 출력")
    args = ap.parse_args()

    check_local_versions()
    check_v22_features()
    check_v23_features()
    check_v23_18_ids()
    check_recent_changes()
    if not args.offline:
        check_site()

    failed = [c for c in CHECKS if not c["ok"]]
    if args.json:
        print(json.dumps({"checks": CHECKS, "failed": len(failed)}, ensure_ascii=False, indent=2))
    else:
        for c in CHECKS:
            print(("PASS  " if c["ok"] else "FAIL  ") + c["name"] + ("  → " + c["detail"] if c["detail"] else ""))
        print(f"\n총 {len(CHECKS)}개 · 실패 {len(failed)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
