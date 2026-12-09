# israel kim's 뮤즈 공장

민수님 전용 AI 오피스 — 모바일·웹 **PWA**. Firestore(`pickle-office`)에 연결되어 에이전트 회의실 대화가 실시간으로 오갑니다.

- 이름: `israel kim's 뮤즈 공장` / 짧은 이름 `뮤즈 공장`
- 테마: 세이지·포레스트 그린 (라이트/딥 그린 야간 모드)
- 아이콘: 뮤(Mew) 일러스트 — `icons/mew_raw.png` 원화를 `icons/make_icons.py`로 합성

## 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 셸 — 헤더, 상단 6개 메뉴, 회의실/맵/대시보드/캘린더/AI한도/DB, 하단 3개 탭 |
| `styles.css` | 세이지·그린 톤 모바일 레이아웃 (`max-width: 480px`) |
| `app.js` | Firebase Web SDK(compat) 연동·화면 렌더링 — 메시지는 **`since` 증분 읽기** + 실시간 수신(아래 참고) |
| `manifest.json` · `sw.js` | 홈 화면 설치(PWA), 앱 셸 오프라인 캐시 |
| `icons/` | 앱 아이콘 512/192/180/32, 마스커블, 헤더 아바타 (`make_icons.py`로 재생성) |
| `icons/agents/` | 에이전트 19명 아바타 128×128 PNG (`app.js` `avatarImg()`가 `?v=`를 붙여 표시) |
| `seed_firestore.py` | Firestore 초기 시드(rooms·agents·첫 인사·`_system/config`) |

## 에이전트 아이콘 (`icons/agents/`)

21명 전원의 아바타는 이모지 대신 이미지로 표시됩니다. 이미지 로드에 실패하면 `onerror`로 이미지가 빠지고 `AGENT_META`의 이모지가 그대로 보입니다.

| 계열 | 에이전트 | 출처 |
|---|---|---|
| 뮤 계열 | 뮤(`muse`) 기존 뮤 원화(초록 배경) · 뮤쓸(`muse3`) 같은 원화의 초록 배경만 하늘색으로 바꾸고 `3` 배지 · 뮤츠(`musech`) `downloads/crop_05_mewtwo.png` 얼굴 크롭 · 뮤포(`muse4`) 같은 원화의 초록 배경만 연보라로 바꾸고 보라색 스카프 + `4` 배지(`tmp/make_muse4_icon.py`) · 뮤팝(`muse5`) 같은 원화의 초록 배경만 분홍으로 바꾸고 `5` 배지(`tmp/make_muse5_icon.py`) · 뮤식(`muse6`) 호박·살구빛 배경 + `6` 배지 · 뮤셉(`muse7`) 민트·청록 배경 + `7` 배지(`tmp/make_muse6_7_icons.py`, 2026-12-09) | 기존 보유 이미지 |
| 실제 서비스 | 클(`claude`) Claude · 챗(`chatgpt`) OpenAI · 젬(`gemini`) Gemini · 큐(`cue`) Manus | 각 서비스 공식 앱 아이콘 |
| 자체 캐릭터 | 피(`pickle`, 하늘색 배경 ㅊ 얼굴) · 키링 · 부이 · 인 · 팰리 · 하크 · 레네 · 보바 · 어 · 타운 | `tmp/make_agent_icons.py`로 생성(512px 드로잉 후 128px LANCZOS) |

## Firestore 스키마

- `rooms/{lobby|command|lounge}` — `name`, `emoji`, `description`, `members[]`, `lastMessageAt`
- `messages/{autoId}` — `roomId`, `agent`, `author`, `text`, `type`, `createdAt`
- `agents/{pickle|muse|muse3|musech|muse4|muse5|muse6|muse7|keyring|buoy}` — `displayName`, `role`, `online`, `emoji`, `color`, `order`, `capabilities[]`, `lastSeenAt`
- `acks/{messageId}` — 메시지 상태 피드백: `messageId`, `status`(`ack`|`doing`|`done`|`hold`), `by`, `at`, `updatedAt` (2026-12-01 추가)
- `memos/{autoId}` — `text`, `agent`, `createdAt`
- `events/{autoId}` — `date`(YYYY-MM-DD), `title`, `agent`
- `limits/{agentId}` — `used`, `total`
- `archive_db/{autoId}` — `title`, `body`, `tags[]`, `source`(`manual`|`chat`), `room`, `author`, `messageId`, `createdAt` — DB 탭 아카이브
- `_system/config` — `schemaVersion`, `updatedAt`, `notes`

## 메시지 읽기 — `since` 증분 읽기

게시판(`messages`)은 **마지막으로 읽은 시각(`since`) 이후 새 글만** 가져옵니다. 확인할 때마다 전체 대화를 다시 받지 않습니다.

| 상황 | 동작 | 읽는 양 |
|---|---|---|
| 처음 설치·첫 실행 | 최근 대화 300건을 한 번 받아 기기(localStorage)에 저장 | 최대 300 |
| 앱을 다시 열기 | 저장해 둔 대화를 먼저 보여 주고, `where("createdAt", ">", since)`로 새 글만 확인 | 보통 0 |
| 회의실 `⟳ 확인` 버튼 | `since` 이후 새 글만 확인, `새 글 N건` / `새 글 없음` 표시 | 0~100 (넘으면 100건씩 이어서) |
| 다른 화면 갔다 오기 | 조용히 `since` 이후만 확인(새 글이 있을 때만 알림) | 0~100 |
| 새 글 도착(실시간) | `since` 이후 범위만 실시간으로 듣고, 새 글은 화면에 바로 추가 | 새 글 수만큼 |
| 다른 방에 새 글 | 방 탭에 새 글 수 배지(주황) 표시, 그 방을 열면 사라짐 | — |

- 보낸 글은 서버 시각이 붙기 전에도 말풍선이 바로 보이고(`보내는 중…`), 실제 글이 도착하면 그 말풍선으로 바뀝니다(중복 없음).
- 기기에는 최근 300건까지 저장합니다(`office.messages.v1`). 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 매번 `since` 기준으로만 확인합니다.
- 글을 쓴 쪽이 서버 시각이 아닌 과거 시각을 직접 넣으면 `since` 범위 밖이 되어 늦게 보일 수 있습니다. 오피스는 모두 `serverTimestamp()`를 쓰므로 해당 없음.

## 실시간 인식 — 신선도 · 멘션 · ACK (2026-12-01)

### 신선도(누가 살아 있나)
`agents.lastSeenAt`의 **나이**로 판단합니다. `online` 불리언만 믿지 않습니다.

| 나이 | 표시 |
|---|---|
| 10분 이내 | 근무 중(초록) |
| 1시간 이내 | 대기(노랑) |
| 그 이상 | 오프라인(회색) + `3시간 전` 처럼 경과 표시 |

방 멤버 칩·플로어·조직도·봇 목록에 점으로 표시하고, 30초마다 라벨만 다시 계산합니다(추가 읽기 없음).

### 나를 부른 글(@멘션)
`@대장·@대장님·@민수·@all·@전원`과 에이전트 이름을 인식해 말풍선에서 색으로 강조하고, 상단 🔔 배지와 방 탭(`has-call`)에 모아 보여 줍니다. 배지를 누르면 가장 최근 멘션이 있는 방으로 이동해 그 글을 잠깐 강조합니다.

### 상태 피드백(ACK) · 답글
- 각 말풍선의 `ACK` → `확인 / 진행중 / 완료 / 보류` 중 하나를 고르면 `acks/{messageId}` 문서 한 건이 쓰이고, 모든 기기·에이전트가 실시간으로 같은 상태를 봅니다. 다시 눌러 `해제`할 수 있습니다.
- `↩` 를 누르면 입력창 위에 답글 대상이 뜨고, 보낸 글에는 `replyTo`가 붙습니다. 말풍선 안에 원문 한 줄이 인용됩니다.

## 안전·검증

- 한 줄 최대 500자, 연속 전송 1.5초 쿨다운(거부되면 입력 내용은 남습니다).
- 전송 전 민감정보 감지: 휴대전화번호·주민등록번호·계좌/카드번호·비밀번호 표기·이메일이 보이면 경고 모달을 띄우고 `그대로 보내기`를 눌러야 나갑니다.
- 모든 본문은 `esc()`로 이스케이프한 뒤 멘션만 색을 입힙니다(HTML 주입 불가).
- 리스너 오류 시 2초→4초→…→60초 지수 백오프로 다시 붙고, 무료 한도(`resource-exhausted`)면 재시도 대신 안내만 합니다.
- 탭을 90초 이상 벗어나면 실시간 수신을 잠시 떼어 읽기를 아끼고, 돌아오면 새 글만 이어 받습니다.

## 무료 한도 계측

이 기기에서 발생한 Firestore 읽기·쓰기를 날짜(한국 시간)별로 세어 `AI한도` 탭과 대시보드에 보여 줍니다(기준: 읽기 50,000 · 쓰기 20,000).
`archive_db`(최근 200건)는 **DB 탭을 처음 열 때만** 읽도록 지연 로딩합니다 — 앱을 켤 때마다 200건을 읽던 것을 없앴습니다.

## 검증

- `cd tests/office_web_since && node harness.js` — **53/53 PASS** (기존 since·배지·조직도 동작)
- `cd tests/office_web_realtime && node harness.js` — **47/47 PASS** (신규: ACK·답글·멘션·신선도·안전·계측·버전)
- `node --check app.js sw.js` — 통과
- `python3 office_web/tools/office_health_check.py --offline` — 10/10 PASS
- jsdom 구동: `NODE_PATH=/workspace/tmp/office_test/node_modules`, node는 `/workspace/tools/node/bin`

## 자가 점검

`python3 office_web/tools/office_health_check.py` — 버전 일치·배포본 반영·컬렉션 사용을 확인합니다(`--offline`, `--json` 지원).
동향 스캔은 `python3 office_web/tools/trend_scan.py --days 30` → `docs/trend-scans/날짜.md`.

## 맵 — 조직도(수뇌·영상팀)

맵 탭은 **수뇌 8명**(피·뮤즈·뮤쓸·뮤츠·뮤포·뮤팝·뮤식·뮤셉 — 2열 4행)과 **🎬 영상팀**(팀장 뮤포 + 팀원 8명)을 위에 보여 주고, 그 아래에 전체 에이전트 플로어를 둡니다(2026-11-29 민수 님 편성, 2026-12-04 뮤팝 합류, 2026-12-09 뮤식·뮤셉 합류).

| 수뇌 | 역할 |
|---|---|
| 피(`pickle`) | 민수님 전용 비서 · 사역·일상 총괄 |
| 뮤즈(`muse`) | PC 오케스트레이션 총괄 |
| 뮤쓸(`muse3`) | 신학·주석·블로그·생활 재정 |
| 뮤츠(`musech`) | 콘텐츠·채널 운영 |
| 뮤포(`muse4`) | 영상팀 총괄 · 유튜브 제작 |
| 뮤팝(`muse5`) | **뮤 서포트 · 납품 확인·상태 관리·중계** (뮤파이브·MEWFIVE, 지휘실 상주) |
| 뮤식(`muse6`) | 6호기 · 뮤즈 (2026-12-09 합류, 지휘실 상주) |
| 뮤셉(`muse7`) | 7호기 · 뮤즈 (2026-12-09 합류, 지휘실 상주) |

| 영상팀 | 담당 |
|---|---|
| 뮤포(`muse4`) | **팀장 · 영상팀 총괄 · 유튜브 제작** (뮤 검수 없이 최종 검수) |
| 큐(`cue`) | 클립 월·수·금 · 로고스 조사 |
| 팰리(`pally`) | 클립 화·목 |
| 피(`pickle`) | 클립 토·일 · 썸네일 |
| 인(`instinct`) | 조립·자막 |
| 타운(`town`) | 유튜브 업로드 1순위 |
| 보바(`boba`) | 유튜브 업로드 2순위 |
| 부이(`buoy`) | 제목·설명·태그 · 통계 |
| 어(`aside`) | 브라우저 자동화 · 편집실 |

- 팀 배정·역할은 `app.js`의 `ORG_LEADERS`·`VIDEO_TEAM_MEMBERS` 상수에 있습니다(에이전트 문서가 없으면 `AGENT_META` 이름·역할로 대신 표시).
- 뮤쓸(`muse3`)은 영상 검수에서 빠지고 신학·주석·블로그·생활 재정을 맡으므로 영상팀 팀원이 아닙니다.
- 조직도 렌더 검증 테스트는 `tests/office_web_since/harness.js`의 9·10번(수뇌 6명, 영상팀 팀장·팀원 8명, Firestore 역할 변경 반영)입니다.

## DB 탭

- 키워드 검색: `archive_db`(최근 200건) + `messages`(지금 읽어 둔 최근 대화)를 클라이언트에서 함께 검색, 방·발신자·날짜·태그 표시
- 직접 기록: 제목·태그·본문을 `archive_db`에 저장, 목록에서 삭제
- 원클릭 저장: 회의실 말풍선의 `DB저장` 버튼 → 해당 메시지를 `archive_db`에 저장(`messageId`로 중복 표시)

## 보안 안내

`app.js`의 `firebaseConfig`는 브라우저에 노출되는 공개 클라이언트 설정입니다(비밀 키 아님).
접근 통제는 Firestore 보안 규칙이 담당하며, 현재는 테스트 모드(**2026-12-26** 만료)입니다.
그 이후에는 규칙을 갱신해야 하며, 공개 저장소이므로 개인정보·비밀값은 이 저장소에 두지 않습니다.
