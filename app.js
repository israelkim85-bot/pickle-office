/* israel kim's 뮤즈 공장 — pickle-office Firestore 연동 PWA */
(function () {
  'use strict';

  /* ── Firebase 설정 (공개 클라이언트 설정) ── */
  const firebaseConfig = {
    apiKey: 'AIzaSyAc9O77pmZkBmoThTysqMiknd-cDG-QRIs',
    authDomain: 'pickle-office.firebaseapp.com',
    projectId: 'pickle-office',
    storageBucket: 'pickle-office.firebasestorage.app',
    messagingSenderId: '525719336167',
    appId: '1:525719336167:web:ce36d6ada504c3df665e42'
  };

  /* 컬렉션에 문서가 없을 때 쓰는 기본 표시값 */
  /* color = 그 멤버 아바타(아이콘)의 배경 색을 밝게 맞춘 값 — 2026-12-12 뮤츠 지시로
     전 멤버를 아바타 색 기준으로 정리(v23-10). 무지개(뮤브)만 아래 AVATAR_GRADIENTS를 쓴다. */
  const AGENT_META = {
    pickle:  { emoji: '🧡', color: '#d5eefc', name: '피',        role: '민수님 전용 비서 · 사역·일상 총괄' },
    muse1:   { emoji: '🖥️', color: '#e3f0df', name: '뮤',        role: '수뇌 · 소셜·캘린더·볼트 총괄' },
    muse3:   { emoji: '📱', color: '#e4ecf8', name: '뮤쓸',      role: '신학·주석·블로그·생활 재정' },
    musech:  { emoji: '💠', color: '#d7e4fd', name: '뮤츠',      role: '콘텐츠·채널 운영' },
    muse4:   { emoji: '🟣', color: '#ede9fe', name: '뮤포',      role: '영상팀 총괄 · 유튜브 제작' },
    muse5:   { emoji: '🎈', color: '#fbe3f0', name: '뮤팝',      role: '뮤 서포트 · 납품 확인·상태 관리·중계' },
    muse6:   { emoji: '🌰', color: '#fbe8cf', name: '뮤직',      role: '6호기 · 뮤즈' },
    muse7:   { emoji: '🌿', color: '#d9f2ea', name: '뮤셉',      role: '7호기 · 뮤즈' },
    muse8:   { emoji: '🌫️', color: '#eaedf1', name: '뮤엣',     role: '8호기 · 소셜 동향 조사' },
    muse9:   { emoji: '🌸', color: '#f9c3d8', name: '뮤란',      role: '9호기 · 뮤즈 (역할 미정)' },
    muse10:  { emoji: '🌌', color: '#1e2a5a', name: '뮤텐',      role: '10호기 · 뮤즈 (역할 미정)' },
    muse11:  { emoji: '🍃', color: '#e4f8c8', name: '뮤븐',      role: '11호기 · 뮤즈 (역할 미정)' },
    muse12:  { emoji: '🌈', color: '#dcc8f2', name: '뮤브',      role: '12호기 · 뮤즈 (역할 미정)' },
    keyring: { emoji: '🔑', color: '#f7ebe4', name: '키링',      role: '설문·기프티콘·주문/배송' },
    buoy:    { emoji: '🛟', color: '#e9f0e6', name: '부이',      role: '재정·지원금·출석체크' },
    cue:     { emoji: '🎬', color: '#f6f1e3', name: '큐',        role: '영상·로고스 조사' },
    claude:  { emoji: '✍️', color: '#f8dcd1', name: '클',        role: '1청년부 설교·다듬기' },
    chatgpt: { emoji: '🎨', color: '#dcfce7', name: '챗',        role: '이미지·공과' },
    gemini:  { emoji: '💎', color: '#eaeafc', name: '젬',        role: '설교 초안·코딩' },
    instinct: { emoji: '🧩', color: '#fce7f3', name: '인',        role: 'PPT·영상 조립' },
    pally:   { emoji: '🦙', color: '#ffedd5', name: '팰리',      role: 'HWPX·영상 백업' },
    hark:    { emoji: '🦉', color: '#e0e7ff', name: '하크',      role: 'HWP·PPT·코딩' },
    rene:    { emoji: '🔍', color: '#ccfbf1', name: '레네',      role: '검수·공과지' },
    boba:    { emoji: '🎵', color: '#fef9c3', name: '보바',      role: '게임 BGM' },
    aside:   { emoji: '🌐', color: '#f3e8ff', name: '어',        role: '브라우저 자동화' },
    town:    { emoji: '📺', color: '#fee2e2', name: '타운',      role: '유튜브 업로드' },
    click:   { emoji: '🖱️', color: '#e9edf9', name: '클릭',      role: '일상팀 · 메멘토 AI 비서' },
    /* 버드(bird) — 네이버 AI 비서, 2026-12-16 합류. 일상팀 소속(일상·대회의실·라운지).
       색은 아이콘 배경(싱그러운 그린) 기준. 지시안 #dcfce7은 챗(chatgpt)과 같은 값이라
       아바타 색 기준 정리(v23-10) 규칙에 따라 한 단계 진한 그린 #bbf7d0을 쓴다(ΔE76 14.2). */
    bird:    { emoji: '🐦', color: '#bbf7d0', name: '버드',      role: '일상팀 · 네이버 AI 비서' },
    boss:    { emoji: '👤', color: '#f6e7d4', name: '대장님',    role: '민수님' }
  };

  /* ── 맵 조직도: 수뇌 + 영상팀 편성 (2026-11-29 민수 님 결정, 2026-12-04 뮤팝 합류) ──
     · 영상팀 총괄은 뮤포(muse4) — 뮤 검수 없이 영상 주도·최종 검수
     · 뮤쓸(muse3)은 영상 검수에서 빠지고 신학·주석·블로그·생활 재정에 집중
     · 뮤팝(muse5, 뮤파이브·MEWFIVE)은 다섯 번째 뮤즈 — 뮤 서포트(납품 확인·상태 관리·중계), 지휘실 상주
     · 뮤직(muse6)·뮤셉(muse7)은 2026-12-09 합류한 6·7호기 뮤즈 — 지휘실 상주
     · 뮤엣(muse8)·뮤란(muse9)은 2026-12-12 합류한 8·9호기 뮤즈 — 지휘실 상주
     · 2026-12-16(v23-14) 뮤↔뮤엣 자리 교체: 뮤엣(muse8, 표시 이름 뮤즈·🖥️)이 오케스트레이션 총괄(수뇌 2번째 자리),
       뮤(muse, 표시 이름 뮤엣·🌫️)는 8호기 자리 — 이름·아바타·역할·순서를 서로 바꿈
     · 2026-12-17(v23-17) 오늘 역할로 이름 통일: muse8 = 뮤(수뇌 · 소셜·캘린더·볼트 총괄), muse = 뮤엣(8호기 · 소셜 동향 조사)
     · 2026-12-17(v23-18) 에이전트 ID 통일: 뮤 = muse1(수뇌 2번째 자리), 뮤엣 = muse8(8호기 자리) — 옛 muse 문서는 삭제
     · 뮤텐(muse10)·뮤븐(muse11)은 2026-12-12 합류한 10·11호기 뮤즈(역할 미정) — 지휘실 상주
     · 뮤브(muse12)는 2026-12-12 마지막으로 합류한 12호기 뮤즈(역할 미정) — 지휘실 상주, 수뇌 13명(2열 7행) */
  const ORG_LEADERS = ['pickle', 'muse1', 'muse3', 'musech', 'muse4', 'muse5', 'muse6', 'muse7', 'muse8', 'muse9', 'muse10', 'muse11', 'muse12'];
  const ORG_LEADER_TAGS = {
    pickle: '총괄', muse1: '수뇌 총괄', muse3: '일상·신학', musech: '콘텐츠·채널', muse4: '영상팀 팀장', muse5: '뮤 서포트',
    muse6: '6호기', muse7: '7호기', muse8: '8호기 · 소셜조사', muse9: '9호기', muse10: '10호기', muse11: '11호기', muse12: '12호기'
  };
  const VIDEO_TEAM_LEADER = 'muse4';
  const VIDEO_TEAM_MEMBERS = [
    { id: 'cue',      job: '클립 월·수·금',  etc: '로고스' },
    { id: 'pally',    job: '클립 화·목' },
    { id: 'pickle',   job: '클립 토·일',    etc: '썸네일' },
    { id: 'instinct', job: '조립·자막' },
    { id: 'town',     job: '유튜브 업로드 1순위' },
    { id: 'boba',     job: '유튜브 업로드 2순위' },
    { id: 'buoy',     job: '제목·설명·태그', etc: '통계' },
    { id: 'aside',    job: '브라우저 자동화', etc: '편집실' }
  ];
  const VIDEO_TEAM_IDS = VIDEO_TEAM_MEMBERS.reduce(function (m, x) { m[x.id] = x; return m; }, {});

  /* 회의실 기본 방 메타 — rooms 컬렉션을 아직 못 읽었을 때(오프라인·첫 로딩)만 사용 */
  const COMMON_ROOM_IDS = ['lobby', 'command', 'lounge'];
  const ROOM_FALLBACK = [
    { id: 'lobby',   emoji: '🏛️', name: '대회의실', description: '공모전 · 프로젝트',      order: 1 },
    { id: 'command', emoji: '🩵', name: '지휘실',   description: '실무 지휘 · 즉시 실행', order: 2 },
    { id: 'lounge',  emoji: '☕', name: '라운지',   description: '잡담 · 아이디어',        order: 3 }
  ];

  /* ── 실시간 피드백: 메시지 상태(ACK) ──
     · messages 컬렉션은 since 증분이라 오래된 글의 상태 변경이 다시 오지 않는다.
     · 그래서 상태만 담는 작은 컬렉션 `acks`(문서 ID = 메시지 ID)를 따로 듣는다.
       읽기 비용: 처음 ACK_LIMIT건 + 바뀔 때 1건. 글 본문은 다시 읽지 않는다. */
  const ACK_STATUS = [
    { id: 'ack',   label: '확인',  emoji: '👀' },
    { id: 'doing', label: '진행중', emoji: '🛠️' },
    { id: 'done',  label: '완료',  emoji: '✅' },
    { id: 'hold',  label: '보류',  emoji: '⏸️' }
  ];
  const ACK_LIMIT = 120;

  /* ── v24: 공지별 확인 현황 집계 ──
     · 공지 1건마다 '누가 확인했는지'를 표로 보여 주고 미확인자 수를 요약한다.
     · 추가 읽기 0 — 이미 받아 둔 messages·acks·reads만으로 센다.
     · acks는 글 1건에 문서 1개(마지막 확인 답)라 '확인'은 한 사람만 남는다.
       여러 사람의 흔적은 reads(읽음 도장)로 함께 본다. */
  const CK_DEFAULT = 12;    // 처음에 보여 주는 공지 수
  const CK_STEP = 12;       // [이전 공지 더 보기] 한 번에 더 보는 수
  const CK_ROWS = 6;        // 공지 1건에서 처음 펼치는 멤버 줄 수
  const CK_STATES = {
    ack:   { emoji: '👀', label: '확인',   cls: 'ack' },
    doing: { emoji: '🛠️', label: '진행중', cls: 'doing' },
    done:  { emoji: '✅', label: '완료',   cls: 'done' },
    hold:  { emoji: '⏸️', label: '보류',   cls: 'hold' },
    read:  { emoji: '👁', label: '읽음',   cls: 'read' },
    '':    { emoji: '·',  label: '미확인', cls: 'none' }
  };
  const CK_RANK = { '': 0, read: 1, hold: 2, ack: 2, doing: 3, done: 4 };  // 표 정렬: 미확인 먼저

  /* ── v21: 읽음(reads) · 확인 답(acks 확장) · 반응(reactions) · 재직 상태 · 미답 경고 ──
     · reads/{messageId}__{agentId}      { messageId, by, at, updatedAt }
     · reactions/{messageId}__{key}__{agentId} { messageId, key, emoji, by, at, updatedAt }
     · acks/{messageId}` 는 기존 4상태에 summary·deadline 을 더한다(있으면 표시).
     문서 ID가 정해져 있어 REST 한 번(PATCH/POST :commit)으로 뮤즈들도 그대로 쓸 수 있다. */
  const READS_LIMIT = 120;
  const REACT_LIMIT = 120;
  const READS_KEY = 'office.reads.v1';     // 이 기기에서 이미 도장 찍은 읽음(다시 쓰지 않음)
  const NOTIFY_KEY = 'office.notify.v1';   // 브라우저 알림 켜기/끄기
  const PRESENCE_KEY = 'office.presence.v1'; // 마지막으로 고른 내 상태
  const HEARTBEAT_KEY = 'office.heartbeat.v1';
  const HEARTBEAT_MS = 10 * 60 * 1000;     // 재직 표시 갱신(10분에 1쓰기 이내)
  const LATE_MS = 3 * 60 * 1000;           // 3분이 지나도 확인 답이 없으면 '3분+ 미답'
  const REACTIONS = [
    { key: 'like',  emoji: '👍', label: '좋아요' },
    { key: 'heart', emoji: '❤️', label: '중요' },
    { key: 'eyes',  emoji: '👀', label: '보는 중' }
  ];
  const PRESENCE_CHOICES = [
    { id: 'working', label: '재직 중', short: '재직' },
    { id: 'online',  label: '온라인',  short: '온라인' },
    { id: 'away',    label: '자리비움', short: '자리비움' },
    { id: 'offline', label: '오프라인', short: '오프라인' }
  ];

  /* ── v20: 지시함 · 완료 필터 · 소통 지표 ──
     · 메시지에 `to`(지시 받을 에이전트 ID, 배열도 허용)나 `assignee`가 있으면 그 사람 앞 지시다.
     · 필터는 모두 기기에 이미 받아 둔 메시지·상태로만 계산한다(추가 읽기 0). */
  const ROOM_KEY = 'office.room.v1';   /* v23-23(2026-12-31): 마지막으로 보던 방을 기기에 기억 — 다시 열면 그 방으로 시작 */
  const VIEWER_KEY = 'office.viewer.v2';   /* 이 화면에서 '나'로 볼 에이전트 — v23-14: 기기에 남은 옛 선택(v1)을 버리고 대장님 기본값으로 시작 */
  const SILENT_MS = 6 * 60 * 60 * 1000;    // 이 시간 넘게 글을 안 남긴 멤버 = 조용한 뮤즈
  const FLOW_MS = 60 * 60 * 1000;          // 최근 1시간 = 대화가 도는지 보는 창

  /* ── 신선도 기준: lastSeenAt이 얼마나 오래됐는지로 근무/대기/오래됨 판단 ── */
  const PRESENCE_ACTIVE_MS = 10 * 60 * 1000;   // 10분 안에 흔적 = 근무 중
  const PRESENCE_IDLE_MS = 60 * 60 * 1000;     // 1시간 안 = 자리비움, 그 이상 = 오래됨(v23)

  /* ── v23: 긴 글 접기 기준 ──
     본문이 CHAR를 넘거나 줄바꿈이 LINES줄을 넘으면 앞부분만 보여 주고 [더 보기]로 편다. */
  const LONG_CHARS = 280;
  const LONG_LINES = 8;

  /* ── 입력 안전장치 ── */
  const MSG_MAX = 500;          // 한 줄 최대 길이(index.html maxlength와 동일)
  const SEND_COOLDOWN = 1500;   // 연속 전송 최소 간격(ms)

  /* ── 무료 한도 자체 계측(Spark: 읽기 5만/일 · 쓰기 2만/일) ── */
  const BUDGET_KEY = 'office.budget.v1';
  const BUDGET_READS = 50000;
  const BUDGET_WRITES = 20000;

  const state = {
    view: 'meeting',
    room: 'lobby',
    pendingRoom: null,
    rooms: {},
    agents: [],
    messages: [],
    memos: [],
    limits: [],
    events: [],
    archive: [],
    dbQuery: '',
    dbReady: true,
    archiveLoaded: false,
    savedMsgIds: {},
    acks: {},        // messageId -> { status, by, at, summary, deadline }
    reads: {},       // messageId -> { agentId: at }  (읽음 도장)
    reactions: {},   // messageId -> { key: { agentId: at } }
    readStamped: {}, // 이 기기에서 이미 읽음 도장을 찍은 'messageId|agent'
    mentionPick: [], // @팝업에서 고른 대상(여러 명)
    mentionOpen: false,
    mentionItems: [],
    mentionIdx: 0,
    lateCount: 0,    // 3분+ 확인 답이 없는 지시 수
    notifyOn: false,
    myStatus: '',
    ackOpen: null,   // ACK 선택 칩을 펼친 메시지 ID
    replyTo: null,   // 답글 대상 { id, text, who, roomId }
    expanded: {},    // v23: [더 보기]로 펼친 긴 글 ID → 1
    who: 'boss',     // 이 화면에서 '나'로 보는 에이전트(지시함 기준) — v23-14: 기본 대장님
    inboxOn: false,  // 내 앞 지시만 모아 보기
    todoOn: false,   // 완료 안 된 지시만 보기
    sendTo: '',      // 보낼 글의 받는 사람(빈 값 = 전체)
    toOpen: false,   // 받는 사람 고르기 줄 펼침
    whoSig: '',      // '나' 선택 목록 시그니처(불필요한 재렌더 방지)
    mentionCount: 0,
    mentionRooms: {},
    calloutId: null,
    checkins: { room: 'all', waitOnly: false, limit: CK_DEFAULT, open: {} }, // v24 확인 현황 패널 상태
    status: 'connecting', // connecting | live | down
    listenState: 'idle',  // idle | live | paused | retry
    retryCount: 0,
    lastSendAt: 0,
    budget: { day: '', reads: 0, writes: 0 },
    budgetWarned: false,
    calCursor: new Date(),
    calSelected: null,
    lastSnapAt: null,
    unread: {},   // 방별 새 글 수(마지막 확인 이후)
    roomSeen: {}  // 방별 마지막으로 본 시각(ISO)
  };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* 에이전트 아이콘 아바타 — 아이콘 이미지를 깔고, 로드 실패 시 기존 이모지가 그대로 보인다 */
  const AVATAR_V = '21';   // v23-18: muse1·muse8 아바타 파일 이름 통일(muse.png 제거)
  function avatarSrc(id) { return 'icons/agents/' + encodeURIComponent(id) + '.png?v=' + AVATAR_V; }
  /* 아바타 바탕색 — 문서 색을 쓰되, 아이콘이 무지개인 멤버(뮤브)는 그라디언트로 덮는다.
     Firestore agents/{id}.color는 hex 하나로 남겨 옛 툴·파서가 깨지지 않게 하고,
     화면에서만 여기 정의한 무지개를 보여 준다. */
  const AVATAR_GRADIENTS = {
    muse12: 'linear-gradient(135deg,#f9a8bf,#f7bd8c,#f2dc7a,#9bd97e,#8ec3f2,#b39ce8)'
  };
  function avBg(a) {
    if (!a) return '#e6e9f7';
    return AVATAR_GRADIENTS[a.id] || a.color || '#e6e9f7';
  }
  function avatarImg(a, cls) {
    if (!a || !a.id || a.id === 'boss') return '';
    return '<img class="av-img' + (cls ? ' ' + cls : '') + '" src="' + avatarSrc(a.id) + '" alt="" aria-hidden="true" loading="lazy" onerror="this.remove()">';
  }
  const dateKey = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  /* ── 신선도·멘션·한도·안전 도우미 ── */
  function fmtAgo(v) {
    var d = toDate(v);
    if (!d) return '';
    var s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }

  /* 에이전트 신선도 — online 불리언보다 lastSeenAt의 나이가 실제에 가깝다.
     v21: 에이전트가 스스로 밝힌 status(working·online·away·offline)를 먼저 읽고,
     흔적이 1시간 넘게 없으면 어떤 표시든 실제 활동으로 보지 않는다.
     v23: online=true여도 흔적이 1시간 넘게 없으면 '오래됨'으로 따로 적어,
          지금 움직이는 에이전트(재직 중·온라인)와 구분한다. 흔적이 아예 없으면 '기록 없음'. */
  function presenceOf(a) {
    if (a && a.unknown) return { state: 'idle', label: '확인 중', short: '확인 중', ago: '', status: '' };
    var d = a && a.lastSeenAt ? toDate(a.lastSeenAt) : null;
    var age = d ? Date.now() - d.getTime() : null;
    var st = a && a.status ? String(a.status) : '';
    var ago = d ? fmtAgo(d) : '';
    if (age != null && age >= PRESENCE_IDLE_MS) {
      return a && a.online
        ? { state: 'stale', label: '오래됨', short: '오래됨', ago: ago, status: 'stale' }
        : { state: 'stale', label: '오프라인', short: '오프라인', ago: ago, status: 'offline' };
    }
    if (st === 'offline') return { state: 'stale', label: '오프라인', short: '오프라인', ago: ago, status: 'offline' };
    if (st === 'away') return { state: 'idle', label: '자리비움', short: '자리비움', ago: ago, status: 'away' };
    if (st === 'online') return { state: 'active', label: '온라인', short: '온라인', ago: ago, status: 'online' };
    if (st === 'working') return { state: 'active', label: '재직 중', short: '재직', ago: ago, status: 'working' };
    if (age != null && age < PRESENCE_ACTIVE_MS) return { state: 'active', label: '재직 중', short: '재직', ago: ago, status: 'working' };
    if (age != null) return { state: 'idle', label: '자리비움', short: '자리비움', ago: ago, status: 'away' };
    if (!d) {
      /* lastSeenAt이 한 번도 없던 문서 — online 플래그만 남은 경우와 구분한다 */
      if (a && a.online) return { state: 'active', label: '온라인', short: '온라인', ago: '', status: 'online' };
      return { state: 'stale', label: '기록 없음', short: '기록 없음', ago: '', status: 'offline' };
    }
    return a && a.online
      ? { state: 'active', label: '재직 중', short: '재직', ago: '', status: 'working' }
      : { state: 'idle', label: '자리비움', short: '자리비움', ago: '', status: 'away' };
  }
  function presenceDot(p) {
    return '<i class="oc-dot' + (p.state === 'active' ? ' on' : p.state === 'idle' ? ' warn' : ' off') + '"' +
      ' title="' + esc(p.label + (p.ago ? ' · ' + p.ago : '')) + '"></i>';
  }

  /* 멘션 — @all·@대장·@민수 + 에이전트 표시 이름 */
  function mentionNames() {
    var names = ['대장님', '대장', '민수', 'all', '전원'];
    Object.keys(AGENT_META).forEach(function (k) {
      if (AGENT_META[k] && AGENT_META[k].name) names.push(AGENT_META[k].name);
    });
    (state.agents || []).forEach(function (a) { if (a.displayName) names.push(a.displayName); });
    names.sort(function (a, b) { return b.length - a.length; });
    return names;
  }
  const BOSS_MENTION_RE = /@\s*(대장님?|민수|all|전원)/;
  function mentionsBoss(text) { return BOSS_MENTION_RE.test(String(text || '')); }

  /* ── v20 지시함 도우미 ──
     `to`는 문자열·배열 모두 받는다. assignee도 같은 뜻으로 본다.
     필드가 없는 예전 글은 빈 배열 → 어느 지시함에도 들어가지 않는다(깨지지 않음). */
  function normTargets(v) {
    if (!v) return [];
    if (Array.isArray(v)) return v.map(String).filter(Boolean);
    if (typeof v === 'object' && Array.isArray(v.values)) return v.values.map(String).filter(Boolean);
    return String(v).split(/[,\s]+/).filter(Boolean);
  }
  function msgTargets(m) {
    if (!m) return [];
    var t = normTargets(m.to);
    normTargets(m.assignee).forEach(function (x) { if (t.indexOf(x) < 0) t.push(x); });
    normTargets(m.mentions).forEach(function (x) { if (t.indexOf(x) < 0) t.push(x); });
    return t;
  }
  function hasTarget(m) { return msgTargets(m).length > 0; }
  function isDone(m) { var a = m && state.acks[m.id]; return !!(a && a.status === 'done'); }
  /* '지시' = 누군가에게 지정됐거나(to/assignee) ACK가 달린 글. 잡담 전체를 지시로 세지 않는다. */
  function isInstruction(m) { return hasTarget(m) || !!(m && state.acks[m.id]); }
  function agentDisplay(id) { return id === 'boss' ? '대장님' : (agentOf(id).displayName || id); }
  /* v21-1: 이 화면의 '나' = 실제 글 작성자. 선택값이 비어 있으면 대장님(boss)으로 본다.
     전송·로컬 에코·재전송·답글·확인 답·반응·읽음·재직 표시가 모두 이 한 값을 쓴다.
     (v21까지는 쓰기 경로에 'boss'가 박혀 있어 '나'를 뮤셉으로 골라도 대장님으로 올라갔다) */
  function myId() { return state.who || 'boss'; }
  function myAuthor() { return agentDisplay(myId()); }
  /* 입력창 안내 — 지금 글이 누구 이름으로 올라가는지 늘 보이게 */
  function composerHint() {
    if (state.sendTo) return agentDisplay(state.sendTo) + '에게 지시를 한 줄로 (@all = 전원)';
    return '작성자 ' + myAuthor() + ' · 한 줄 지시 (@로 여러 명 부르기)';
  }
  function updateComposerHint() {
    var i = $('#msgInput');
    if (i && !i.value) i.placeholder = composerHint();
  }

  /* 본문이 그 에이전트를 @이름으로 불렀는지 — 더 긴 이름의 앞부분(@뮤 ↔ @뮤즈)은 제외 */
  function mentionOf(text, id) {
    var name = agentDisplay(id);
    if (!name || name === id) return false;
    try {
      return new RegExp('@\\s*' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![가-힣A-Za-z0-9])').test(String(text || ''));
    } catch (e) { return false; }
  }

  /* 그 에이전트 앞으로 온 글인가 — to/assignee 지정 또는 @이름 멘션 (to가 all/전원이면 전원) */
  function addressedTo(m, id) {
    if (!m || !id) return false;
    var t = msgTargets(m);
    if (t.indexOf(id) >= 0 || t.indexOf('all') >= 0 || t.indexOf('전원') >= 0) return true;
    return mentionOf(m.text, id);
  }
  /* 이 글이 지금 '나'를 부르는가 — 멘션 배지·브라우저 알림 판단용.
     지금 고른 '나'(이름·받는 사람)나 전원 호출, 그리고 화면 뒤의 민수 님(@대장님·@민수)을 부르는 글. */
  function callsMe(m) {
    if (!m) return false;
    return addressedTo(m, myId()) || mentionsBoss(m.text);
  }

  /* 지시 받은 사람 표시 — '→ 뮤포 · 키링' */
  function toLabel(m) {
    var t = msgTargets(m).filter(function (x) { return x !== 'all' && x !== '전원'; });
    if (!t.length) return (msgTargets(m).length ? '전원' : '');
    return t.map(function (x) { return agentDisplay(x); }).join(' · ');
  }

  /* 이스케이프한 본문에 멘션만 색을 입힌다(원문 HTML은 절대 통과시키지 않음) */
  function mentionHTML(text) {
    var out = esc(text);
    var names = mentionNames().map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    if (!names.length) return out;
    try {
      out = out.replace(new RegExp('@(' + names.join('|') + ')', 'g'), '<span class="mention">@$1</span>');
    } catch (e) { /* 정규식 실패 시 이스케이프 본문 그대로 */ }
    return out;
  }

  /* v23: 본문의 http(s) URL만 클릭 링크로 바꾼다.
     · URL 조각만 떼어 먼저 이스케이프한 뒤 href·글자 양쪽에 넣는다(원문 HTML은 통과하지 않음).
     · href는 esc()를 거치고 http(s)만 허용하므로 javascript: 같은 주소는 만들어지지 않는다.
     · 링크 뒤에 붙은 마침표·괄호는 링크 밖으로 뺀다. */
  const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;
  function trimUrlTail(s) {
    var tail = '';
    for (var i = 0; i < 4 && s.length; i++) {
      var c = s.slice(-1);
      if ('.,;:!?\'"'.indexOf(c) >= 0) { tail = c + tail; s = s.slice(0, -1); continue; }
      if (c === ')' && s.split(')').length > s.split('(').length) { tail = c + tail; s = s.slice(0, -1); continue; }
      if (c === ']' && s.split(']').length > s.split('[').length) { tail = c + tail; s = s.slice(0, -1); continue; }
      break;
    }
    return { url: s, tail: tail };
  }
  function messageHTML(text) {
    var src = String(text == null ? '' : text);
    var out = '', last = 0, m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(src))) {
      var u = trimUrlTail(m[0]);
      if (u.url.length < 9) continue;                 // 'http://'만 있는 조각은 링크로 만들지 않는다
      out += mentionHTML(src.slice(last, m.index));
      out += '<a class="msg-link" href="' + esc(u.url) + '" target="_blank" rel="noopener noreferrer">' + esc(u.url) + '</a>' + esc(u.tail);
      last = m.index + m[0].length;
    }
    out += mentionHTML(src.slice(last));
    return out;
  }

  /* v23: 긴 글 — 글자 수나 줄 수가 기준을 넘으면 [더 보기]로 접어 둔다 */
  function isLongMsg(m) {
    var t = String((m && m.text) || '');
    if (!t) return false;
    if (t.length > LONG_CHARS) return true;
    return t.split('\n').length > LONG_LINES;
  }

  /* ── v21: 읽음 · 확인 답 · 반응 · 멘션 고르기 · 재직 상태 · 미답 경고 ──
     모두 이미 받아 둔 메시지/acks/reads/reactions 상태로만 계산한다(글 본문 재읽기 없음). */
  function isBroadcast(m) {
    var t = msgTargets(m);
    return t.indexOf('all') >= 0 || t.indexOf('전원') >= 0;
  }
  /* 이 글을 확인해야 하는 사람 — to·assignee·mentions, all/전원이면 방 멤버 전원 */
  function expectedReaders(m) {
    if (!m) return [];
    var t = msgTargets(m).filter(function (x) { return x !== 'all' && x !== '전원'; });
    if (isBroadcast(m)) {
      var r = state.rooms[m.roomId] || {};
      var mem = Array.isArray(r.members) ? r.members.slice() : [];
      if (!mem.length) mem = state.agents.map(function (a) { return a.id; });
      t = mem.filter(function (x) { return x !== 'boss'; });
    }
    var out = [];
    t.forEach(function (x) { if (x !== m.agent && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function readersOf(mid) { return Object.keys(state.reads[mid] || {}); }
  function readsLineHTML(m) {
    if (!m || m.pending || !hasTarget(m)) return '';
    var readers = readersOf(m.id);
    var expected = expectedReaders(m);
    var unknown = expected.filter(function (id) { return readers.indexOf(id) < 0; });
    var html = '<div class="read-line">👁 읽음 ' + readers.length + '명';
    if (unknown.length) {
      var names = unknown.slice(0, 3).map(agentDisplay).join(', ');
      html += ' <span class="rl-wait">· 미확인: ' + esc(names) + (unknown.length > 3 ? ' 외 ' + (unknown.length - 3) + '명' : '') + '</span>';
    } else if (expected.length) {
      html += ' <span class="rl-done">· 모두 확인</span>';
    }
    return html + '</div>';
  }

  function reactionCount(mid, key) { return Object.keys((state.reactions[mid] || {})[key] || {}).length; }
  function iReacted(mid, key) { return !!((state.reactions[mid] || {})[key] || {})[myId()]; }
  function reactionsRowHTML(m) {
    if (!m || m.pending) return '';
    return '<div class="reacts">' + REACTIONS.map(function (r) {
      var n = reactionCount(m.id, r.key), on = iReacted(m.id, r.key);
      return '<button class="react-chip' + (on ? ' is-on' : '') + '" type="button" data-react="' + esc(m.id) + '" data-rk="' + r.key +
        '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(r.label) + '">' + r.emoji + (n ? ' <b>' + n + '</b>' : '') + '</button>';
    }).join('') + '</div>';
  }

  /* 3분+ 미답 — 지시인데 3분이 지나도록 acks(확인 답)가 한 건도 없는 글 */
  function isLate(m) {
    if (!m || m.pending || !m.createdAt || !hasTarget(m)) return false;
    if (state.acks[m.id] && state.acks[m.id].status) return false;
    return (Date.now() - m.createdAt.getTime()) >= LATE_MS;
  }
  function lateBadgeHTML(m) {
    if (!isLate(m)) return '';
    return '<span class="late-badge" title="지시 후 3분이 지나도록 확인 답(acks)이 없습니다">3분+ 미답</span>';
  }
  function countLate() {
    var n = 0;
    state.messages.forEach(function (m) { if (isLate(m)) n++; });
    return n;
  }

  /* ── v24: 공지별 확인 현황 집계 ──
     '공지'로 세는 글 = 이 화면이 받아 둔 최근 글 중
       (1) 지시 대상이 있는 글(to·assignee·@멘션, to가 all/전원이면 그 방 전원)
       (2) 확인 답(acks)이 달린 글
     처럼 '누군가 확인해야 하는 글'만. 대상도 확인 답도 없는 잡담은 표에서 뺀다.
     멤버 상태 = 확인(acks를 남긴 사람·상태) > 읽음(reads 도장) > 미확인. */
  function isNoticeMsg(m) {
    if (!m || m.pending || !m.createdAt) return false;
    if (!String(m.text || '').trim()) return false;
    return hasTarget(m) || !!(state.acks[m.id] && state.acks[m.id].status);
  }
  function memberCheck(m, id) {
    var ac = state.acks[m.id];
    if (ac && ac.status && ac.by === id) return { key: ac.status, at: ac.at || null };
    var at = (state.reads[m.id] || {})[id];
    if (at) return { key: 'read', at: toDate(at) };
    return { key: '', at: null };
  }
  /* 공지 1건의 멤버별 줄 + 요약(확인·읽음·미확인) */
  function noticeRows(m) {
    var expected = expectedReaders(m);
    var rows = expected.map(function (id) {
      var st = memberCheck(m, id);
      return { id: id, key: st.key, at: st.at };
    });
    rows.sort(function (a, b) {
      var d = (CK_RANK[a.key] || 0) - (CK_RANK[b.key] || 0);
      if (d) return d;
      return (a.at ? a.at.getTime() : 0) - (b.at ? b.at.getTime() : 0);
    });
    var ackN = 0, readN = 0, unreadN = 0;
    rows.forEach(function (r) {
      if (!r.key) unreadN++;
      else if (r.key === 'read') readN++;
      else ackN++;
    });
    var outside = readersOf(m.id).filter(function (id) { return expected.indexOf(id) < 0; }).length;
    return { rows: rows, ackN: ackN, readN: readN, unreadN: unreadN, outside: outside, total: rows.length };
  }
  /* 방 필터를 적용한 공지 목록 — 최신 글이 먼저 */
  function noticeList() {
    var room = state.checkins.room;
    return state.messages.filter(function (m) {
      if (!isNoticeMsg(m)) return false;
      if (room && room !== 'all' && m.roomId !== room) return false;
      return true;
    }).sort(function (a, b) { return b.createdAt.getTime() - a.createdAt.getTime(); });
  }
  function ckRowHTML(row) {
    var a = agentOf(row.id);
    var s = CK_STATES[row.key] || CK_STATES[''];
    return '<tr class="ck-row ck-is-' + s.cls + '">' +
      '<td class="ck-who"><span class="ck-av" style="background:' + esc(avBg(a)) + '">' + a.emoji + '</span>' +
      '<span class="ck-name">' + esc(agentDisplay(row.id)) + '</span></td>' +
      '<td class="ck-st"><span class="ck-pill ck-p-' + s.cls + '">' + s.emoji + ' ' + esc(s.label) + '</span></td>' +
      '<td class="ck-at">' + (row.at ? esc(fmtShort(row.at)) : '—') + '</td></tr>';
  }
  function ckCardHTML(m, s) {
    var r = roomInfo(m.roomId);
    var ac = state.acks[m.id];
    var open = !!state.checkins.open[m.id];
    var rows = open ? s.rows : s.rows.slice(0, CK_ROWS);
    var rest = s.rows.length - rows.length;
    var text = String(m.text || '').replace(/\s+/g, ' ').trim();
    var snippet = text.length > 110 ? text.slice(0, 110) + '…' : text;
    var allDone = s.total > 0 && s.unreadN === 0;
    var ackChip = (ac && ac.status) ? '<span class="ck-b ck-b-ack">' + (CK_STATES[ac.status] || CK_STATES.ack).emoji + ' ' +
        esc(agentDisplay(ac.by) + ' ' + (CK_STATES[ac.status] || CK_STATES.ack).label) + '</span>' : '';
    var html = '<article class="ck-card' + (allDone ? ' is-done' : '') + '" data-ck-card="' + esc(m.id) + '">' +
      '<div class="ck-top">' +
        '<span class="ck-room">' + esc(r.emoji + ' ' + r.name) + '</span>' +
        '<span class="ck-by">' + esc(agentDisplay(m.agent)) + '</span>' +
        '<span class="ck-time">' + esc(fmtShort(m.createdAt)) + '</span>' +
        '<button class="ck-jump" type="button" data-ck-jump="' + esc(m.id) + '" title="그 방에서 이 글 보기" aria-label="그 방에서 이 글 보기">↗</button>' +
      '</div>' +
      '<p class="ck-text">' + esc(snippet) + '</p>' +
      '<div class="ck-badges">' +
        (s.total
          ? '<span class="ck-b ck-b-wait">🙋 미확인 ' + s.unreadN + '명</span>' +
            '<span class="ck-b ck-b-read">👁 확인·읽음 ' + (s.ackN + s.readN) + '/' + s.total + '</span>'
          : '<span class="ck-b">🙋 받는 사람 미지정</span>') +
        ackChip +
        (ac && ac.deadline ? '<span class="ck-b ck-b-dline">⏰ ' + esc(ac.deadline) + '</span>' : '') +
        (s.outside ? '<span class="ck-b">밖 ' + s.outside + '명 읽음</span>' : '') +
      '</div>';
    if (!s.total) {
      html += '<p class="ck-none">받는 사람(to·assignee·@멘션)이 지정되지 않은 글입니다 — 확인 답만 달려 있어 집계할 대상이 없습니다.</p>';
      return html + '</article>';
    }
    html += '<table class="ck-table"><thead><tr><th scope="col">멤버</th><th scope="col">상태</th><th scope="col">시각</th></tr></thead><tbody>' +
      rows.map(ckRowHTML).join('') + '</tbody></table>';
    if (rest > 0) html += '<button class="ck-more" type="button" data-ck-rows="' + esc(m.id) + '">' + rest + '명 더 보기</button>';
    else if (open && s.rows.length > CK_ROWS) html += '<button class="ck-more" type="button" data-ck-rows="' + esc(m.id) + '">접기</button>';
    return html + '</article>';
  }
  /* 확인 현황 패널 — 공지·지시별 확인 집계(방 필터 · 미확인만 보기) */
  function renderCheckins() {
    var box = $('#ckList');
    if (!box) return;
    var sel = $('#ckRoom');
    if (sel) {
      var opts = '<option value="all">모든 방</option>' + roomList().map(function (r) {
        return '<option value="' + esc(r.id) + '">' + esc((r.emoji || '💬') + ' ' + (r.name || r.id)) + '</option>';
      }).join('');
      if (sel.innerHTML !== opts) sel.innerHTML = opts;
      sel.value = state.checkins.room || 'all';
    }
    var waitBtn = $('#ckWaitOnly');
    if (waitBtn) {
      waitBtn.classList.toggle('is-on', !!state.checkins.waitOnly);
      waitBtn.setAttribute('aria-pressed', state.checkins.waitOnly ? 'true' : 'false');
    }
    var all = noticeList().map(function (m) { return { m: m, s: noticeRows(m) }; });
    var totalN = all.length;
    var waitN = 0, doneN = 0, unreadSum = 0;
    all.forEach(function (x) {
      if (x.s.unreadN > 0) waitN++;
      else if (x.s.total > 0) doneN++;
      unreadSum += x.s.unreadN;
    });
    var grid = $('#ckStatGrid');
    if (grid) {
      grid.innerHTML = [
        { n: String(totalN), l: '공지·지시' },
        { n: String(waitN), l: '미확인 남은 공지' },
        { n: String(unreadSum), l: '미확인 인원 합계' },
        { n: String(doneN), l: '모두 확인' }
      ].map(function (x) {
        return '<div class="stat"><b>' + esc(x.n) + '</b><span>' + esc(x.l) + '</span></div>';
      }).join('');
    }
    var shown = state.checkins.waitOnly ? all.filter(function (x) { return x.s.unreadN > 0; }) : all;
    var page = shown.slice(0, state.checkins.limit);
    box.innerHTML = page.length
      ? page.map(function (x) { return ckCardHTML(x.m, x.s); }).join('')
      : '<div class="ck-empty"><strong>' + (state.checkins.waitOnly ? '미확인 남은 공지가 없습니다' : '집계할 공지가 없습니다') + '</strong>' +
        (state.checkins.waitOnly ? '모든 공지의 대상 멤버가 확인하거나 읽었습니다.' : '지시 대상(to·assignee·@멘션)이 있는 글이나 확인 답이 달린 글이 아직 없습니다.') + '</div>';
    var more = $('#ckMore');
    if (more) more.hidden = shown.length <= state.checkins.limit;
    var hint = $('#ckHint');
    if (hint) {
      hint.textContent = shown.length
        ? '공지 ' + shown.length + '건 중 ' + page.length + '건 표시 · 표는 미확인 멤버부터 나옵니다'
        : '';
    }
  }

  /* @멘션 고르기 팝업 — 수뇌 먼저, 여러 명 고를 수 있다 */
  function mentionCandidates(q) {
    var list = [{ id: 'all', name: '전원', role: '모든 뮤즈', emoji: '📣', lead: false }];
    ORG_LEADERS.forEach(function (id) {
      var a = agentOf(id);
      list.push({ id: id, name: a.displayName, role: a.role || '', emoji: a.emoji, lead: true });
    });
    state.agents.forEach(function (a) {
      if (a.id === 'boss' || ORG_LEADERS.indexOf(a.id) >= 0) return;
      list.push({ id: a.id, name: a.displayName, role: a.role || '', emoji: a.emoji, lead: false });
    });
    var qq = String(q || '').trim().toLowerCase();
    if (qq) list = list.filter(function (x) { return x.name.toLowerCase().indexOf(qq) >= 0 || x.id.toLowerCase().indexOf(qq) >= 0; });
    return list.slice(0, 12);
  }
  function currentMentionToken() {
    var input = $('#msgInput');
    if (!input) return null;
    var pos = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    var m = input.value.slice(0, pos).match(/@([^\s@]{0,12})$/);
    return m ? { query: m[1], length: m[0].length, pos: pos } : null;
  }
  function renderMentionPop() {
    var pop = $('#mentionPop');
    if (!pop) return;
    if (!state.mentionOpen) { pop.hidden = true; pop.innerHTML = ''; return; }
    pop.innerHTML = state.mentionItems.length ? state.mentionItems.map(function (x, i) {
      return '<button class="mp-item' + (i === state.mentionIdx ? ' is-sel' : '') + '" type="button" role="option" data-mention="' + esc(x.id) + '">' +
        '<span class="mp-em">' + esc(x.emoji || '🤖') + '</span>' +
        '<span class="mp-body"><b>' + esc(x.name) + '</b>' + (x.lead ? '<em>수뇌</em>' : '') +
        '<span class="mp-role">' + esc(x.role || '') + '</span></span></button>';
    }).join('') : '<div class="mp-empty">맞는 대상이 없습니다</div>';
    pop.hidden = false;
  }
  function openMentionPop(query) {
    state.mentionItems = mentionCandidates(query);
    state.mentionIdx = 0;
    state.mentionOpen = true;
    renderMentionPop();
  }
  function closeMentionPop() { state.mentionOpen = false; renderMentionPop(); }
  function renderMentionPicks() {
    var box = $('#mentionPicks');
    if (!box) return;
    if (!state.mentionPick.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="mpl-label">멘션</span>' + state.mentionPick.map(function (id) {
      return '<button class="mention-pick" type="button" data-unmention="' + esc(id) + '">@' +
        esc(id === 'all' ? 'all' : agentDisplay(id)) + ' ✕</button>';
    }).join('');
  }
  function pickMention(id) {
    var input = $('#msgInput');
    if (!input) return;
    var tok = currentMentionToken();
    var v = input.value;
    var label = id === 'all' ? 'all' : agentDisplay(id);
    var insert = '@' + label + ' ';
    var pos = tok ? tok.pos : (typeof input.selectionStart === 'number' ? input.selectionStart : v.length);
    input.value = tok
      ? v.slice(0, pos - tok.length) + insert + v.slice(pos)
      : v.slice(0, pos) + insert + v.slice(pos);
    if (state.mentionPick.indexOf(id) < 0) state.mentionPick.push(id);
    closeMentionPop();
    renderMentionPicks();
    input.focus();
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* 무시 */ }
  }
  function onMsgInput() {
    syncCallChips();
    var tok = currentMentionToken();
    if (!tok) { if (state.mentionOpen) closeMentionPop(); return; }
    openMentionPop(tok.query);
  }
  function onMsgKeydown(e) {
    if (!state.mentionOpen) return;
    var n = state.mentionItems.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!n) return;
      state.mentionIdx = (state.mentionIdx + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      renderMentionPop();
      return;
    }
    if (e.key === 'Enter' && n) { e.preventDefault(); pickMention(state.mentionItems[state.mentionIdx].id); return; }
    if (e.key === 'Escape') { e.preventDefault(); closeMentionPop(); }
  }

  /* ── v22: 긴급 중지 · @호출 ──
     ① 긴급 중지 — 상단 빨간 버튼. 지금 열려 있는 모든 방에 `[🛑 긴급 중지]` 공지를 한 번에 올린다.
        멤버 쪽 워처·폴링은 이 문구를 감지해 진행 중 작업을 멈추고 그 방에 상태를 보고한다.
        해제도 같은 방식(`[🛑 중지 해제]`)이고, 최근 글을 기준으로 상단 배너를 띄운다.
     ② @호출 — 입력창 바로 위에 지금 방 멤버 칩을 두고, 누르면 `@이름 `이 입력창에 들어간다.
        넣은 대상은 기존 @멘션 자동완성과 같은 `mentions` 메타로도 기록된다. */
  const STOP_TAG = '[🛑 긴급 중지]';
  const STOP_CLEAR_TAG = '[🛑 중지 해제]';
  const STOP_REASON_MAX = 120;

  function stopText(isClear, reason) {
    var why = String(reason || '').trim().slice(0, STOP_REASON_MAX);
    var body = isClear
      ? '긴급 중지가 해제되었습니다. 중단했던 작업을 지시된 순서대로 다시 시작해 주세요.'
      : '진행 중인 작업을 즉시 멈춰 주세요. 하던 일과 멈춘 지점을 이 방에 한 줄로 보고해 주세요.';
    return (isClear ? STOP_CLEAR_TAG : STOP_TAG) + (why ? ' ' + why : '') + ' — ' + body;
  }

  /* 가장 최근 긴급 중지·해제 글 — 지금 중지 상태인지 판단한다(추가 읽기 없음) */
  function stopState() {
    var stop = null, clear = null;
    state.messages.forEach(function (m) {
      if (!m || m.pending || !m.createdAt) return;
      var t = String(m.text || '');
      if (t.indexOf(STOP_CLEAR_TAG) === 0) { if (!clear || m.createdAt > clear.createdAt) clear = m; }
      else if (t.indexOf(STOP_TAG) === 0) { if (!stop || m.createdAt > stop.createdAt) stop = m; }
    });
    if (!stop) return null;
    if (clear && clear.createdAt.getTime() >= stop.createdAt.getTime()) return null;
    return stop;
  }

  var stopSig = '';
  function renderStopBanner() {
    var btn = $('#stopBtn');
    var st = stopState();
    if (btn) {
      btn.classList.toggle('is-live', !!st);
      btn.setAttribute('aria-pressed', st ? 'true' : 'false');
      btn.title = st ? '긴급 중지가 발동 중입니다 · 눌러서 다시 공지' : '긴급 중지 — 모든 방에 중지 공지를 올립니다';
    }
    var box = $('#stopBanner');
    if (!box) return;
    if (!st) {
      stopSig = '';
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    var who = st.agent === myId() ? myAuthor() : agentDisplay(st.agent);
    var reason = String(st.text || '').slice(STOP_TAG.length).split(' — ')[0].trim();
    var sig = st.id + '|' + st.createdAt.getTime() + '|' + reason;
    if (sig === stopSig && !box.hidden) return;
    stopSig = sig;
    box.hidden = false;
    box.innerHTML = '<span class="stb-ico" aria-hidden="true">🛑</span>' +
      '<div class="stb-body"><b>긴급 중지 발동 중</b>' +
        '<span class="stb-meta">' + esc(who) + ' · ' + esc(fmtTime(st.createdAt)) + (reason ? ' · ' + esc(reason) : '') + '</span>' +
        '<span class="stb-note">진행 중 작업을 멈추고, 각 방에 상태를 한 줄로 남겨 주세요.</span></div>' +
      '<button class="stb-release" type="button" data-stop-release="1">중지 해제</button>';
  }

  function openStopModal() {
    var n = Object.keys(state.rooms || {}).length;
    openModal('긴급 중지 — 전 방에 공지', [
      { name: 'reason', type: 'text', label: '사유 (선택)', placeholder: '예: 중복 결제 확인 — 잠시 멈춤' }
    ], function (v) {
      broadcastStop(false, v.reason);
      return true;
    }, {
      okLabel: '🛑 전 방에 중지 공지',
      danger: true,
      note: '지금 열려 있는 <b>' + (n || roomList().length) + '개 방</b>에 <b>[🛑 긴급 중지]</b> 공지를 함께 올립니다.<br>' +
        '멤버들의 워처가 이 문구를 보면 하던 작업을 멈추고 그 방에 상태를 보고합니다.'
    });
  }

  function openReleaseModal() {
    openModal('중지 해제 — 전 방에 공지', [
      { name: 'reason', type: 'text', label: '사유 (선택)', placeholder: '예: 확인 끝 — 다시 시작' }
    ], function (v) {
      broadcastStop(true, v.reason);
      return true;
    }, {
      okLabel: '전 방에 해제 공지',
      note: '모든 방에 <b>[🛑 중지 해제]</b> 공지를 올려 작업을 다시 시작하게 합니다.'
    });
  }

  var stopBusy = false;
  function broadcastStop(isClear, reason) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    if (stopBusy) { toast('이미 전 방에 공지를 올리는 중입니다.'); return; }
    if (!Object.keys(state.rooms || {}).length) { toast('방 목록을 아직 읽지 못했습니다. 잠시 후 다시 눌러 주세요.'); return; }
    var rooms = roomList();
    if (!rooms.length) { toast('방 목록을 불러오지 못했습니다.'); return; }
    var text = stopText(isClear, reason).slice(0, MSG_MAX);
    var word = isClear ? '중지 해제' : '긴급 중지';
    var ok = 0, failed = 0;
    stopBusy = true;
    toast(rooms.length + '개 방에 ' + word + ' 공지를 올리는 중…');
    var jobs = rooms.map(function (r) {
      var payload = { roomId: r.id, agent: myId(), author: myAuthor(), text: text, type: 'system', to: 'all' };
      var echoId = addEcho(payload);
      payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      return db.collection('messages').add(payload).then(function () {
        ok++;
        bumpBudget('write', 1);
        db.collection('rooms').doc(r.id).set({
          lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(function () { /* 방 시각 갱신 실패는 공지에 영향 없음 */ });
      }).catch(function (err) {
        failed++;
        console.error('stop broadcast error', r.id, err);
        markEcho(echoId, { failed: true, confirm: false });
      });
    });
    return Promise.all(jobs).then(function () {
      stopBusy = false;
      renderChat();
      if (failed) {
        toast(word + ' ' + ok + '개 방 전송 · ' + failed + '개 방 실패 — 다시 시도해 주세요.');
        return;
      }
      toast(ok + '개 방에 ' + word + ' 공지를 올렸습니다.');
    });
  }

  /* @호출 — 지금 방 멤버(나·대장님 제외). rooms.members 순서를 그대로 따른다. */
  function callCandidates() {
    var r = state.rooms[state.room] || {};
    var members = Array.isArray(r.members) ? r.members.slice() : [];
    if (!members.length) members = state.agents.map(function (a) { return a.id; });
    var me = myId();
    var out = [];
    members.forEach(function (id) {
      if (!id || id === 'boss' || id === me) return;
      if (out.some(function (x) { return x.id === id; })) return;
      var a = agentOf(id);
      out.push({ id: id, name: agentDisplay(id), emoji: a.emoji || '🤖', color: a.color || '#e6e9f7' });
    });
    return out;
  }

  var callSig = '';
  function renderCallRow() {
    var box = $('#callRow');
    if (!box) return;
    var list = callCandidates();
    var view = $('#view-meeting');
    if (view) view.classList.toggle('has-calls', list.length > 0);
    var sig = state.room + '|' + myId() + '|' + list.map(function (x) { return x.id + ':' + x.name; }).join(',');
    if (sig === callSig) { syncCallChips(); return; }
    callSig = sig;
    if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = '<span class="call-label">@호출</span>' + list.map(function (x) {
      var a = agentOf(x.id);
      return '<button class="call-chip" type="button" data-call="' + esc(x.id) + '" aria-pressed="false" title="' + esc(x.name + ' 부르기') + '">' +
        '<span class="chip-av" style="background:' + esc(avBg(x)) + '">' + esc(x.emoji) + avatarImg(a, 'chip-img') + '</span>@' + esc(x.name) + '</button>';
    }).join('');
    syncCallChips();
  }

  /* 입력창에 이미 들어 있는 이름은 칩을 '골라짐'으로 표시한다 */
  function syncCallChips() {
    var box = $('#callRow'), input = $('#msgInput');
    if (!box || !input) return;
    var v = input.value || '';
    $$('[data-call]', box).forEach(function (b) {
      var on = mentionTokenIn(v, agentDisplay(b.getAttribute('data-call')));
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 본문이 그 이름을 @으로 부르는지 — 더 긴 이름의 앞부분(@뮤 ↔ @뮤즈)은 제외 */
  function mentionTokenIn(v, name) {
    if (!name) return false;
    try {
      return new RegExp('@\\s*' + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![가-힣A-Za-z0-9])').test(String(v || ''));
    } catch (e) { return false; }
  }

  function insertCall(id) {
    var input = $('#msgInput');
    if (!input) return;
    var name = agentDisplay(id);
    var v = input.value || '';
    if (mentionTokenIn(v, name)) {            // 이미 불렀으면 중복 삽입 없이 커서만
      input.focus();
      try { input.setSelectionRange(v.length, v.length); } catch (e) { /* 무시 */ }
      syncCallChips();
      toast('이미 @' + name + ' 이(가) 들어 있습니다.');
      return;
    }
    var pos = typeof input.selectionStart === 'number' ? input.selectionStart : v.length;
    var before = v.slice(0, pos), after = v.slice(pos);
    var pre = before && !/\s$/.test(before) ? ' ' : '';
    var inserted = pre + '@' + name + ' ';     // 커서 뒤가 글자여도 한 칸이 이미 벌어진다
    input.value = before + inserted + after;
    input.focus();
    try { input.setSelectionRange((before + inserted).length, (before + inserted).length); } catch (e) { /* 무시 */ }
    if (state.mentionPick.indexOf(id) < 0) state.mentionPick.push(id);   // @팝업과 같은 mentions 메타
    renderMentionPicks();
    syncCallChips();
  }

  /* 재직 상태 — 내가 고른 상태를 agents/{나}에 남긴다(웹에서 전환 가능) */
  function renderPresence() {
    var btn = $('#presenceBtn'), name = $('#presenceName'), dot = $('#presenceDot'), lab = $('#presenceLabel');
    if (!btn) return;
    var a = agentOf(myId());
    var p = presenceOf(a);
    /* 대장님은 agents 문서(재직 기록)를 만들지 않으므로 '기록 없음' 대신 '접속 중'으로 보여 준다 */
    if (myId() === 'boss' && !state.myStatus) p = { state: 'active', label: '접속 중', short: '접속 중', ago: '', status: 'online' };
    if (state.myStatus) {
      PRESENCE_CHOICES.forEach(function (c) {
        if (c.id !== state.myStatus) return;
        p = { state: c.id === 'away' ? 'idle' : c.id === 'offline' ? 'stale' : 'active', label: c.label, short: c.short, status: c.id };
      });
    }
    if (name) name.textContent = myAuthor();
    if (lab) lab.textContent = p.label;
    if (dot) dot.className = 'pd-dot ' + p.state;
    btn.className = 'presence-badge is-' + p.state;
    btn.setAttribute('aria-label', '내 상태: ' + p.label + ' · 눌러서 바꾸기');
  }
  function setMyPresence(st) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    var ch = null;
    PRESENCE_CHOICES.forEach(function (x) { if (x.id === st) ch = x; });
    if (!ch) return;
    state.myStatus = st;
    try { localStorage.setItem(PRESENCE_KEY, st); } catch (e) { /* 무시 */ }
    renderPresence();
    if (myId() === 'boss') { toast('내 상태: ' + ch.label); return; }   // 대장님은 에이전트 재직 기록을 만들지 않는다
    db.collection('agents').doc(myId()).set({
      status: st,
      online: st === 'working' || st === 'online',
      lastSeenAt: firebase.firestore.FieldValue.serverTimestamp(),
      statusUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(function () {
      bumpBudget('write', 1);
      toast('내 상태: ' + ch.label);
    }).catch(function (err) {
      state.myStatus = '';
      renderPresence();
      toast('상태 변경 실패: ' + ((err && err.code) || '권한 확인'));
    });
  }
  function openPresenceModal() {
    var a = agentOf(myId());
    var p = presenceOf(a);
    openModal('내 상태', [
      {
        name: 'status', type: 'select', label: myAuthor() + ' 님의 재직 상태', value: p.status || 'working',
        options: PRESENCE_CHOICES.map(function (c) { return { value: c.id, label: c.label }; })
      }
    ], function (v) { setMyPresence(v.status); return true; });
  }
  function touchPresence() {
    if (!db) return;
    if (myId() === 'boss') return;   // 대장님은 재직 기록(agents 문서)을 만들지 않는다
    var last = 0;
    try { last = Number(localStorage.getItem(HEARTBEAT_KEY) || 0); } catch (e) { /* 무시 */ }
    if (Date.now() - last < HEARTBEAT_MS) return;
    try { localStorage.setItem(HEARTBEAT_KEY, String(Date.now())); } catch (e) { /* 무시 */ }
    db.collection('agents').doc(myId()).set({
      lastSeenAt: firebase.firestore.FieldValue.serverTimestamp(),
      online: true
    }, { merge: true }).then(function () { bumpBudget('write', 1); }).catch(function () { /* 무시 */ });
  }

  /* 브라우저 웹 알림 — 앱/탭이 열려 있는 동안 새 글·@멘션을 알린다 */
  function renderNotifyBtn() {
    var b = $('#notifyBtn');
    if (!b) return;
    b.textContent = state.notifyOn ? '🔔' : '🔕';
    b.classList.toggle('is-on', !!state.notifyOn);
    b.setAttribute('aria-pressed', state.notifyOn ? 'true' : 'false');
    b.setAttribute('aria-label', state.notifyOn ? '브라우저 알림 끄기' : '브라우저 알림 켜기');
    b.title = state.notifyOn ? '웹 알림 켜짐 — 새 글·@멘션을 알려 줍니다' : '웹 알림 꺼짐 — 눌러서 켜기';
  }
  function initNotify() {
    try { state.notifyOn = localStorage.getItem(NOTIFY_KEY) === '1'; } catch (e) { /* 무시 */ }
    renderNotifyBtn();
  }
  function toggleNotify() {
    var N = typeof window !== 'undefined' ? window.Notification : null;
    if (!N) { toast('이 브라우저는 웹 알림을 지원하지 않습니다.'); return; }
    function save(on) {
      state.notifyOn = on;
      try { localStorage.setItem(NOTIFY_KEY, on ? '1' : '0'); } catch (e) { /* 무시 */ }
      renderNotifyBtn();
    }
    if (state.notifyOn) { save(false); toast('웹 알림을 껐습니다.'); return; }
    function on() { save(true); toast('웹 알림을 켰습니다. 새 글·@멘션이 오면 알려 드립니다.'); }
    if (N.permission === 'granted') { on(); return; }
    if (N.permission === 'denied') { toast('브라우저가 알림을 차단하고 있습니다. 주소창 옆 사이트 설정에서 허용해 주세요.'); return; }
    try {
      var ret = N.requestPermission(function (res) {
        if (res === 'granted') on(); else toast('알림 권한이 허용되지 않았습니다.');
      });
      if (ret && typeof ret.then === 'function') {
        ret.then(function (res) { if (res === 'granted') on(); }, function () { /* 무시 */ });
      }
    } catch (e) { toast('알림 권한을 요청하지 못했습니다.'); }
  }
  function notifyNew(list) {
    if (!state.notifyOn || typeof window === 'undefined') return;
    var N = window.Notification;
    if (!N || N.permission !== 'granted') return;
    var now = Date.now();
    if (typeof state.lastNotifyAt === 'number' && now - state.lastNotifyAt < 3000) return;
    var fresh = (list || []).filter(function (m) {
      return m && !m.pending && m.agent !== myId() && m.createdAt && now - m.createdAt.getTime() < 120000;
    });
    if (!fresh.length) return;
    var m = fresh[fresh.length - 1];
    var mine = callsMe(m);
    state.lastNotifyAt = now;
    try {
      var n = new N('뮤즈 공장 · ' + agentDisplay(m.agent) + (mine ? ' (나를 부름)' : ' · ' + roomInfo(m.roomId).name), {
        body: String(m.text || '').slice(0, 120),
        tag: 'office-' + m.id,
        icon: 'icons/avatar-256.png'
      });
      n.onclick = function () {
        try { window.focus(); setRoom(m.roomId); showView('meeting'); } catch (e) { /* 무시 */ }
      };
    } catch (e) { /* 알림 생성 실패는 앱 동작에 영향 없음 */ }
  }

  /* 읽음 도장 — 지시/공지 글에만, 이 기기에서 한 번씩, 한 번에 최대 12건 */
  function loadReadStamps() {
    try {
      var o = JSON.parse(localStorage.getItem(READS_KEY) || '{}');
      if (o && typeof o === 'object' && !Array.isArray(o)) state.readStamped = o;
    } catch (e) { /* 무시 */ }
  }
  function saveReadStamps() {
    try {
      var keys = Object.keys(state.readStamped || {}).slice(-600);
      var o = {};
      keys.forEach(function (k) { o[k] = 1; });
      state.readStamped = o;
      localStorage.setItem(READS_KEY, JSON.stringify(o));
    } catch (e) { /* 무시 */ }
  }
  function markReads(roomId) {
    if (!db || !roomId || !firebase) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    var now = Date.now();
    var list = state.messages.filter(function (m) {
      if (!m || m.pending || !m.createdAt) return false;
      if (m.roomId !== roomId) return false;
      if (m.agent === myId()) return false;        // 내가 쓴 글에는 도장을 찍지 않는다(대장님 글도 '나'가 다르면 읽음 대상)
      if (!hasTarget(m)) return false;
      if (now - m.createdAt.getTime() > 7 * 86400000) return false;
      var k = m.id + '|' + myId();
      if (state.readStamped[k]) return false;
      if (readersOf(m.id).indexOf(myId()) >= 0) { state.readStamped[k] = 1; return false; }
      return true;
    }).slice(-12);
    if (!list.length) return;
    list.forEach(function (m) {
      state.readStamped[m.id + '|' + myId()] = 1;
      db.collection('reads').doc(m.id + '__' + myId()).set({
        messageId: m.id,
        by: myId(),
        roomId: m.roomId,
        at: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).then(function () { bumpBudget('write', 1); }).catch(function () { /* 다음에 다시 */ });
    });
    saveReadStamps();
  }
  var readTimer = null;
  function scheduleMarkReads() {
    clearTimeout(readTimer);
    readTimer = setTimeout(function () { markReads(state.room); }, 900);
  }

  /* 이모지 반응 — reactions/{messageId}__{key}__{agent} 한 건(누르면 토글) */
  function toggleReaction(msgId, key) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    if (!isMasterSession()) { toast('반응은 대장님 로그인 후에 남길 수 있어요.'); openLoginModal(); return; }
    var r = null;
    REACTIONS.forEach(function (x) { if (x.key === key) r = x; });
    if (!r) return;
    var by = myId();
    var ref = db.collection('reactions').doc(msgId + '__' + key + '__' + by);
    if (iReacted(msgId, key)) {
      ref.delete().then(function () { toast(r.emoji + ' 반응을 뺐습니다.'); })
        .catch(function () { toast('반응 변경 실패'); });
      return;
    }
    ref.set({
      messageId: msgId, key: key, emoji: r.emoji, by: by,
      at: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(function () { bumpBudget('write', 1); })
      .catch(function (err) {
        if (isQuotaError(err)) { toast('오늘 쓰기 한도에 닿았습니다.'); return; }
        toast('반응 저장 실패: ' + ((err && err.code) || '권한 확인'));
      });
  }

  /* 확인 답 — acks/{messageId}에 이해 한 줄·마감을 남기고, 그 방에 replyTo 답글도 남긴다 */
  function confirmAck(msgId) {
    var m = findMsg(msgId);
    if (!m) { toast('메시지를 찾지 못했습니다.'); return; }
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    var head = String(m.text || '').slice(0, 18) + (String(m.text || '').length > 18 ? '…' : '');
    openModal('확인했어 — ' + head, [
      { name: 'summary', type: 'text', label: '이해한 내용 한 줄', placeholder: '예: 12/13 주보 초안 3편까지 발송' },
      { name: 'deadline', type: 'text', label: '마감 시간', placeholder: '예: 오늘 18:00 / 12/11 09:00' }
    ], function (v) {
      var summary = String(v.summary || '').trim();
      if (!summary) { toast('이해한 내용을 한 줄 적어 주세요.'); return false; }
      var deadline = String(v.deadline || '').trim();
      var by = myId();
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      db.collection('acks').doc(msgId).set({
        messageId: msgId, status: 'ack', by: by,
        summary: summary.slice(0, 120), deadline: deadline.slice(0, 40),
        at: ts, updatedAt: ts
      }, { merge: true }).then(function () {
        bumpBudget('write', 1);
        return db.collection('messages').add({
          roomId: m.roomId, agent: by, author: agentDisplay(by),
          text: '확인했어 | 이해: ' + summary.slice(0, 120) + ' | 마감: ' + (deadline || '미정'),
          type: 'text', replyTo: msgId,
          replyText: String(m.text || '').slice(0, 140),
          replyWho: m.agent === 'boss' ? '대장님' : agentDisplay(m.agent),
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        bumpBudget('write', 1);
        toast('확인 답을 남겼습니다.');
        renderChat();
      }).catch(function (err) {
        if (isQuotaError(err)) { toast('오늘 쓰기 한도에 닿았습니다.'); return; }
        toast('확인 답 저장 실패: ' + ((err && err.code) || '권한 확인'));
      });
      return true;
    });
  }

  /* 오늘(한국 기준) Firestore 읽기·쓰기 사용량 추정 */
  function dayKeyKST() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function loadBudget() {
    try {
      var o = JSON.parse(localStorage.getItem(BUDGET_KEY) || 'null');
      if (o && o.day === dayKeyKST()) return { day: o.day, reads: Number(o.reads) || 0, writes: Number(o.writes) || 0 };
    } catch (e) { /* 무시 */ }
    return { day: dayKeyKST(), reads: 0, writes: 0 };
  }
  function saveBudget() {
    try { localStorage.setItem(BUDGET_KEY, JSON.stringify(state.budget)); } catch (e) { /* 무시 */ }
  }
  function bumpBudget(kind, n) {
    if (!n) n = 1;
    if (state.budget.day !== dayKeyKST()) state.budget = { day: dayKeyKST(), reads: 0, writes: 0 };
    if (kind === 'write') state.budget.writes += n;
    else state.budget.reads += n;
    saveBudget();
    if (!state.budgetWarned && state.budget.reads >= BUDGET_READS * 0.8) {
      state.budgetWarned = true;
      toast('오늘 Firestore 읽기가 무료 한도의 80%를 넘었습니다.');
    }
    renderBudget();
  }

  /* 민감정보 감지 — 보내기 전에 한 번 묻는다 */
  const SENSITIVE_RULES = [
    { k: '휴대전화번호', re: /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/ },
    { k: '주민등록번호', re: /\d{6}[-\s]?[1-4]\d{6}/ },
    { k: '계좌·카드번호', re: /(?:\d{4}[-\s]?){3,4}\d{0,4}/ },
    { k: '비밀번호 표기', re: /(?:비밀\s*번호|패스워드|password|passwd|pw)\s*[:：=]?\s*\S{4,}/i },
    { k: '이메일 주소', re: /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/ }
  ];
  function scanSensitive(text) {
    var found = [];
    SENSITIVE_RULES.forEach(function (r) {
      if (r.re.test(String(text || '')) && found.indexOf(r.k) < 0) found.push(r.k);
    });
    return found;
  }

  function toDate(v) {
    if (!v) return null;
    if (typeof v.toDate === 'function') return v.toDate();
    if (v instanceof Date) return v;
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtTime(v) {
    var d = toDate(v);
    if (!d) return '방금';
    var h = d.getHours(), ap = h < 12 ? '오전' : '오후';
    h = h % 12; if (h === 0) h = 12;
    return ap + ' ' + h + ':' + pad(d.getMinutes());
  }
  function fmtShort(v) {
    var d = toDate(v);
    if (!d) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + fmtTime(d);
  }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

  /* ── 토스트 ── */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  /* ── 모달 ── */
  var modalSubmit = null;
  var modalCancelCb = null;
  function openModal(title, fields, onSubmit, opts) {
    opts = opts || {};
    $('#modalTitle').textContent = title;
    var body = $('#modalBody');
    body.innerHTML = '';
    if (opts.note) {
      /* 부르는 쪽이 만든 안내 문구만 넣는다(사용자 입력은 여기에 넣지 않음) */
      var note = document.createElement('p');
      note.className = 'modal-note';
      note.innerHTML = opts.note;
      body.appendChild(note);
    }
    fields.forEach(function (f) {
      var el;
      if (f.type === 'select') {
        el = document.createElement('select');
        (f.options || []).forEach(function (o) {
          var op = document.createElement('option');
          op.value = o.value; op.textContent = o.label;
          if (o.value === f.value) op.selected = true;
          el.appendChild(op);
        });
      } else {
        el = document.createElement('input');
        el.type = f.type || 'text';
        el.placeholder = f.placeholder || '';
        if (f.value != null) el.value = f.value;
        if (f.type === 'number') { el.min = '0'; el.inputMode = 'numeric'; }
      }
      el.id = 'mf_' + f.name;
      if (f.label) {
        var lab = document.createElement('label');
        lab.textContent = f.label;
        lab.style.cssText = 'font-size:12.5px;font-weight:700;color:var(--ink-3)';
        body.appendChild(lab);
      }
      body.appendChild(el);
    });
    modalSubmit = function () {
      var values = {};
      fields.forEach(function (f) {
        var el = $('#mf_' + f.name);
        values[f.name] = el ? el.value : '';
      });
      return onSubmit(values);
    };
    $('#modalOk').textContent = opts.okLabel || '저장';
    $('#modalOk').classList.toggle('is-danger', !!opts.danger);
    modalCancelCb = null;
    $('#modal').hidden = false;
    var first = body.querySelector('input,select');
    if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function closeModal() {
    $('#modal').hidden = true;
    modalSubmit = null;
    var cb = modalCancelCb;
    modalCancelCb = null;
    if (cb) { try { cb(); } catch (e) { /* 무시 */ } }
  }

  /* 확인 전용 모달 — 민감정보 경고처럼 값 입력 없이 한 번 묻기만 할 때 */
  function confirmDialog(title, htmlBody, okLabel, onOk, onCancel) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = htmlBody;
    $('#modalOk').textContent = okLabel || '확인';
    $('#modalOk').classList.remove('is-danger');
    modalSubmit = function () {
      modalCancelCb = null;   // 확인했으면 취소 콜백(입력 복원 등)은 부르지 않는다
      try { onOk(); } catch (e) { /* 무시 */ }
      return true;
    };
    modalCancelCb = onCancel || null;
    $('#modal').hidden = false;
  }

  /* ── Firebase ── */
  var db = null;
  var auth = null;
  function initFirebase() {
    try {
      if (typeof firebase === 'undefined') throw new Error('SDK 미로드');
      firebase.initializeApp(firebaseConfig);
      /* v23-21(2026-12-20): 2026-12-26 09:00 KST부터 글쓰기는 비밀번호 로그인(대장님 계정)만 허용된다.
         저장된 대장님 로그인이 있으면 그대로 쓰고, 없으면 익명(읽기 전용)으로 들어간다. */
      try {
        auth = firebase.auth();
        auth.onAuthStateChanged(function (u) {
          if (!u) {
            auth.signInAnonymously().catch(function (e) { console.warn('익명 로그인 실패', (e && e.code) || e); });
          } else {
            syncAuthUi();
          }
        });
      } catch (e) { console.warn('Auth 초기화 실패', e); }
      db = firebase.firestore();
      /* v23-15: 모바일·프록시·불안정 망에서 WebChannel 스트림이 끊길 때
         Long-Polling으로 자동 전환되게 한다(다른 설정은 건드리지 않음). */
      try {
        db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
      } catch (e) { /* 이미 설정을 쓴 뒤여도 앱은 그대로 뜨게 */ }
      try {
        db.enablePersistence({ synchronizeTabs: true }).catch(function () {});
      } catch (e) { /* 사파리 사설모드 등 */ }
      return true;
    } catch (e) {
      console.error(e);
      setStatus('down');
      return false;
    }
  }

  /* ── 대장님 로그인 (v23-21, 2026-12-20) ─────────────────────────
     2026-12-26 09:00 KST부터 오피스 글쓰기(글·반응·확인 등)는 비밀번호 로그인 +
     계정 색인(agent_accounts/{uid}.role == 'master')이 있어야만 된다(규칙 v4).
     로그인 전에는 익명(읽기 전용)으로 들어간다. */
  var AUTH_EMAIL_KEY = 'office.master.email.v1';
  function isMasterSession() {
    if (!auth) return true;   /* Auth SDK를 못 불러온 경우엔 예전처럼 허용 */
    var u = auth.currentUser;
    return !!(u && !u.isAnonymous);
  }
  function syncAuthUi() {
    var b = $('#loginBtn');
    if (!b) return;
    var on = isMasterSession() && auth && auth.currentUser && !auth.currentUser.isAnonymous;
    b.textContent = on ? '👑 대장님' : '🔑 로그인';
    b.classList.toggle('is-on', !!on);
    b.title = on ? '대장님 로그인됨 — 눌러서 로그아웃' : '대장님 로그인 — 글쓰기 켜기';
  }
  function openLoginModal() {
    if (!auth) { toast('로그인 기능을 쓸 수 없습니다.'); return; }
    var saved = '';
    try { saved = localStorage.getItem(AUTH_EMAIL_KEY) || ''; } catch (e) { /* 무시 */ }
    openModal('대장님 로그인 (AI는 watch.py --say)', [
      { name: 'email', label: '이메일 (대장님 전용)', type: 'text', value: saved || 'boss@office.pickle.local' },
      { name: 'password', label: '비밀번호', type: 'password' }
    ], function (v) {
      var em = String(v.email || '').trim();
      var pw = String(v.password || '');
      if (!em || !pw) { toast('이메일과 비밀번호를 넣어 주세요.'); return false; }
      auth.signInWithEmailAndPassword(em, pw).then(function () {
        try { localStorage.setItem(AUTH_EMAIL_KEY, em); } catch (e) { /* 무시 */ }
        toast('대장님으로 로그인했습니다 — 이제 글을 쓸 수 있어요.');
      }).catch(function (err) {
        var c = (err && err.code) || '';
        var why = (c === 'auth/wrong-password' || c === 'auth/invalid-credential') ? '비밀번호가 달라요'
          : c === 'auth/user-not-found' ? '계정을 찾지 못했어요'
          : c === 'auth/too-many-requests' ? '잠시 뒤 다시 시도해 주세요'
          : c === 'auth/network-request-failed' ? '연결이 불안정해요' : (c || '권한 확인');
        toast('로그인 실패 — ' + why);
      });
      return true;
    }, { okLabel: '로그인' });
  }
  function signOutMaster() {
    if (!auth) return;
    auth.signOut().then(function () { toast('로그아웃했습니다 — 이제 보기만 됩니다.'); })
      .catch(function () { toast('로그아웃 실패'); });
  }

  function setStatus(s, note) {
    state.status = s;
    var pill = $('#serverPill'), stateEl = $('#serverState'), dot = $('#ownerDot'), label = $('.server-label');
    pill.classList.toggle('is-live', s === 'live');
    pill.classList.toggle('is-down', s === 'down');
    stateEl.textContent = '';
    label.textContent = note || '서버';
    pill.setAttribute('aria-label', 'AI 서버 ' + (s === 'live' ? '연결됨' : s === 'down' ? '연결 끊김' : '연결 중') + (note ? ' · ' + note : ''));
    dot.classList.toggle('off', s !== 'live');
  }

  function norm(doc) {
    var d = doc.data() || {};
    return { id: doc.id, data: d };
  }

  function listen() {
    if (!db) return;
    var any = false;
    function ok() { if (!any) { any = true; } markLive(); state.lastSnapAt = Date.now(); }
    function fail(err) {
      console.error('listen error', err);
      if (!any) setStatus('down');
      scheduleReconnect(err);
    }

    db.collection('rooms').onSnapshot(function (snap) {
      var map = {};
      snap.forEach(function (doc) { map[doc.id] = doc.data() || {}; });
      state.rooms = map;
      bumpBudget('read', snap.size);
      ensureRoom();
      ok(); renderSubtabs(); renderRoomMeta(); renderRoomPeople(); renderChat(); renderDashboard(); renderCallRow();
    }, fail);

    db.collection('agents').onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        list.push({
          id: doc.id,
          displayName: d.displayName || (AGENT_META[doc.id] || {}).name || doc.id,
          role: d.role || (AGENT_META[doc.id] || {}).role || '',
          emoji: d.emoji || (AGENT_META[doc.id] || {}).emoji || '🤖',
          color: d.color || (AGENT_META[doc.id] || {}).color || '#e6e9f7',
          online: !!d.online,
          status: d.status || '',
          order: typeof d.order === 'number' ? d.order : 99,
          lastSeenAt: d.lastSeenAt
        });
      });
      list.sort(function (a, b) { return a.order - b.order; });
      state.agents = list;
      bumpBudget('read', snap.size);
      ok(); renderRoomMeta(); renderRoomPeople(); renderAgents(); renderFloor(); renderDashboard(); renderPresence(); renderCallRow();
    }, fail);

    /* messages 는 since 증분 읽기 + 로컬 캐시로 따로 붙인다(loadMessages) */
    loadMessages();

    /* 메시지 상태(ACK)만 담는 작은 컬렉션 — 본문을 다시 읽지 않고 상태 변화만 받는다 */
    db.collection('acks').orderBy('updatedAt', 'desc').limit(ACK_LIMIT).onSnapshot(function (snap) {
      var map = {};
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        var mid = d.messageId || doc.id;
        if (!mid) return;
        map[mid] = {
          status: d.status || '', by: d.by || '', at: toDate(d.updatedAt || d.at),
          summary: d.summary || '', deadline: d.deadline || ''
        };
      });
      state.acks = map;
      bumpBudget('read', snap.size);
      ok();
      if (state.view === 'meeting') renderChat();
      renderDashboard();
      if (state.view === 'checkins') renderCheckins();
    }, fail);

    /* v21 — 읽음 도장(reads)과 이모지 반응(reactions). 좁은 limit 두 개만 듣는다. */
    db.collection('reads').orderBy('updatedAt', 'desc').limit(READS_LIMIT).onSnapshot(function (snap) {
      var map = {};
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        var mid = d.messageId || String(doc.id).split('__')[0];
        var by = d.by || '';
        if (!mid || !by) return;
        map[mid] = map[mid] || {};
        map[mid][by] = toDate(d.at || d.updatedAt);
      });
      state.reads = map;
      bumpBudget('read', snap.size);
      ok();
      if (state.view === 'meeting') renderChat();
      renderDashboard();
      if (state.view === 'checkins') renderCheckins();
    }, fail);

    db.collection('reactions').orderBy('updatedAt', 'desc').limit(REACT_LIMIT).onSnapshot(function (snap) {
      var map = {};
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        var mid = d.messageId || String(doc.id).split('__')[0];
        var key = d.key || '';
        var by = d.by || '';
        if (!mid || !key || !by) return;
        map[mid] = map[mid] || {};
        map[mid][key] = map[mid][key] || {};
        map[mid][key][by] = toDate(d.at || d.updatedAt);
      });
      state.reactions = map;
      bumpBudget('read', snap.size);
      ok();
      if (state.view === 'meeting') renderChat();
      if (state.view === 'checkins') renderCheckins();
    }, fail);

    db.collection('memos').orderBy('createdAt', 'desc').limit(60).onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        list.push({ id: doc.id, text: d.text || '', agent: d.agent || 'pickle', createdAt: toDate(d.createdAt) });
      });
      state.memos = list;
      bumpBudget('read', snap.size);
      ok(); renderMemos(); renderDashboard();
    }, fail);

    db.collection('limits').onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        list.push({ id: doc.id, used: Number(d.used || 0), total: Number(d.total || 0), label: d.label || '' });
      });
      state.limits = list;
      bumpBudget('read', snap.size);
      ok(); renderLimits();
    }, fail);

    db.collection('events').onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        if (d.date) list.push({ id: doc.id, date: d.date, title: d.title || '(제목 없음)', agent: d.agent || 'pickle' });
      });
      state.events = list;
      bumpBudget('read', snap.size);
      ok(); renderCalendar();
    }, fail);
  }

  /* archive_db(최근 200건)는 앱을 켤 때마다 읽으면 하루 읽기의 큰 몫을 쓴다.
     DB 탭을 실제로 처음 열 때 한 번만 붙인다(지연 로딩). */
  var archiveUnsub = null;
  function ensureArchive() {
    if (!db || archiveUnsub || state.archiveLoaded) return;
    archiveUnsub = db.collection('archive_db').orderBy('createdAt', 'desc').limit(200).onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        list.push({
          id: doc.id,
          title: d.title || '',
          body: d.body || '',
          tags: Array.isArray(d.tags) ? d.tags : [],
          source: d.source || 'manual',
          room: d.room || '',
          author: d.author || '',
          messageId: d.messageId || '',
          createdAt: toDate(d.createdAt)
        });
        if (d.messageId) state.savedMsgIds[d.messageId] = true;
      });
      state.archive = list;
      state.dbReady = true;
      state.archiveLoaded = true;
      bumpBudget('read', snap.size);
      saveSavedIds();
      markLive();
      renderArchive(); renderChat();
    }, function (err) {
      console.error('archive_db error', err);
      state.dbReady = false;
      renderArchive();
      if (state.view === 'db') toast('archive_db 접근 실패: ' + (err.code || '권한 확인'));
      scheduleReconnect(err);
    });
  }

  /* ── 메시지 읽기: since 증분 읽기 + 기기 로컬 캐시 ──
     - 처음 켤 때만 최근 대화를 한 번 받아 기기에 저장한다.
     - 그 뒤로는 '마지막으로 읽은 시각(since)' 이후 새 글만 묻는다(전체를 다시 받지 않음).
     - 화면에 먼저 캐시를 띄우고, 뒤에서 새 글만 채워 넣는다. */
  const MSG_CACHE_KEY = 'office.messages.v1';
  const MSG_KEEP = 300;   // 기기에 남겨 두는 최근 대화 수
  const MSG_COLD = 300;   // 캐시가 없는 첫 실행에서만 가져오는 최근 대화 수(기존과 같은 깊이)
  const MSG_BATCH = 100;  // since 이후 한 번에 가져오는 최대 건수(넘으면 이어서)

  var msgSince = null;        // Date — 마지막으로 읽은 글 시각
  var unsubMessages = null;   // 실시간 수신 해지 함수
  var msgSnapAt = 0;          // 마지막으로 실시간 창이 스냅샷을 받은 시각(v23-15)
  var checkBusy = false;
  var debugLog = [];

  function dbg(entry) { debugLog.push(entry); if (debugLog.length > 40) debugLog.shift(); }

  function byCreatedAt(a, b) {
    return (a.createdAt ? a.createdAt.getTime() : 0) - (b.createdAt ? b.createdAt.getTime() : 0);
  }
  function msgFromDoc(doc) {
    var d = doc.data() || {};
    var rt = d.replyTo;
    var replyId = typeof rt === 'string' ? rt : (rt && typeof rt === 'object' ? String(rt.id || '') : '');
    var replyText = d.replyText || (rt && typeof rt === 'object' ? String(rt.text || '') : '');
    var replyWho = d.replyWho || (rt && typeof rt === 'object' ? String(rt.who || '') : '');
    return {
      id: doc.id,
      roomId: d.roomId || 'lobby',
      agent: d.agent || 'pickle',
      author: d.author || '',
      text: d.text || '',
      type: d.type || 'text',
      replyTo: replyId,
      replyText: replyText,
      replyWho: replyWho,
      to: d.to || '',
      assignee: d.assignee || '',
      mentions: normTargets(d.mentions),
      createdAt: toDate(d.createdAt)
    };
  }

  /* DB 저장 여부 칩은 archive_db를 읽기 전에도 보여야 하므로 ID만 기기에 남긴다 */
  const SAVED_KEY = 'office.savedIds.v1';
  function loadSavedIds() {
    try {
      var arr = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      if (Array.isArray(arr)) arr.forEach(function (id) { if (id) state.savedMsgIds[id] = true; });
    } catch (e) { /* 무시 */ }
  }
  function saveSavedIds() {
    try {
      var ids = Object.keys(state.savedMsgIds);
      localStorage.setItem(SAVED_KEY, JSON.stringify(ids.slice(-400)));
    } catch (e) { /* 무시 */ }
  }
  function isSavedMsg(id) { return !!(state.savedMsgIds[id] || state.archive.some(function (a) { return a.messageId === id; })); }

  function loadMsgCache() {
    try {
      var raw = localStorage.getItem(MSG_CACHE_KEY);
      if (!raw) return false;
      var obj = JSON.parse(raw);
      if (!obj || !Array.isArray(obj.messages) || !obj.messages.length) return false;
      var list = [];
      obj.messages.forEach(function (m) {
        var d = toDate(m.t);
        if (!m || !m.id || !d) return;
        list.push({ id: m.id, roomId: m.roomId || 'lobby', agent: m.agent || 'pickle', author: m.author || '', text: m.text || '', type: m.type || 'text', replyTo: m.replyTo || '', replyText: m.replyText || '', replyWho: m.replyWho || '', to: m.to || '', assignee: m.assignee || '', mentions: normTargets(m.mentions), createdAt: d });
      });
      if (!list.length) return false;
      list.sort(byCreatedAt);
      state.messages = list;
      state.roomSeen = obj.roomSeen || {};
      var s = toDate(obj.since);
      msgSince = s || (list.length ? list[list.length - 1].createdAt : null);
      return true;
    } catch (e) { return false; }
  }

  function saveMsgCache() {
    try {
      var keep = state.messages.filter(function (m) { return !m.pending && m.createdAt; }).slice(-MSG_KEEP).map(function (m) {
        return { id: m.id, roomId: m.roomId, agent: m.agent, author: m.author, text: m.text, type: m.type, replyTo: m.replyTo || '', replyText: m.replyText || '', replyWho: m.replyWho || '', to: m.to || '', assignee: m.assignee || '', mentions: m.mentions || [], t: m.createdAt.toISOString() };
      });
      localStorage.setItem(MSG_CACHE_KEY, JSON.stringify({
        since: msgSince ? msgSince.toISOString() : null,
        roomSeen: state.roomSeen,
        messages: keep
      }));
    } catch (e) { /* 저장 공간 부족·사생활 보호 모드 */ }
  }

  /* 새로 받은 글을 기존 목록에 합치고 since를 앞으로 옮긴다. 새로 늘어난 건수를 돌려준다. */
  function mergeMessages(list) {
    if (!list || !list.length) return 0;
    var map = {}, added = 0;
    state.messages.forEach(function (m) { map[m.id] = m; });
    list.forEach(function (m) {
      if (!m.createdAt) return;
      if (!map[m.id]) added++;
      map[m.id] = m;
      if (!msgSince || m.createdAt > msgSince) msgSince = m.createdAt;
      dropEchoOf(m, map);   // 같은 작성자의 '보내는 중' 말풍선만 진짜 글로 교체한다
    });
    state.messages = Object.keys(map).map(function (k) { return map[k]; }).sort(byCreatedAt);
    if (state.messages.length > 800) state.messages = state.messages.slice(-800);
    computeUnread();
    return added;
  }

  /* 방별 새 글 수 — 그 방을 보고 있는 중이면 0. 동시에 나를 부른 멘션도 센다. */
  function computeUnread() {
    var u = {};
    var mr = {};
    var mentions = 0;
    if (state.room) state.roomSeen[state.room] = new Date().toISOString();
    state.messages.forEach(function (m) {
      if (m.pending || !m.createdAt) return;
      if (m.roomId === state.room) return;
      var seen = toDate(state.roomSeen[m.roomId]);
      if (seen && m.createdAt <= seen) return;
      u[m.roomId] = (u[m.roomId] || 0) + 1;
      if (m.agent !== myId() && callsMe(m)) {
        mentions++;
        mr[m.roomId] = (mr[m.roomId] || 0) + 1;
      }
    });
    state.unread = u;
    state.mentionRooms = mr;
    state.mentionCount = mentions;
    renderMentionChip();
  }

  function markRoomSeen(roomId) {
    state.roomSeen[roomId] = new Date().toISOString();
  }

  /* since 이후 글만 가져온다(없으면 처음 한 번 최근 대화) */
  function querySince(since, limit) {
    var col = db.collection('messages');
    var q = since
      ? col.where('createdAt', '>', since).orderBy('createdAt', 'asc').limit(limit)
      : col.orderBy('createdAt', 'desc').limit(limit);
    return q.get().then(function (snap) {
      var list = [];
      snap.forEach(function (doc) { list.push(msgFromDoc(doc)); });
      list.sort(byCreatedAt);
      bumpBudget('read', Math.max(1, list.length));
      dbg({ kind: since ? 'since' : 'cold', since: since ? since.toISOString() : null, limit: limit, got: list.length, at: new Date().toISOString() });
      return list;
    });
  }

  /* 한 묶음(MSG_BATCH)씩 이어서 — 묶음이 꽉 찼으면 아직 남은 글이 있다 */
  function catchUp(batch, total) {
    total = total || 0;
    return querySince(msgSince, batch).then(function (list) {
      total += mergeMessages(list);
      if (list.length >= batch) return catchUp(batch, total);
      return total;
    });
  }

  /* 같은 확인이 겹치지 않게(실시간 알림이 몰릴 때 중복 조회 방지) */
  var catchingUp = false;
  function safeCatchUp(batch) {
    if (catchingUp) return Promise.resolve(-1);
    catchingUp = true;
    return catchUp(batch).then(function (n) {
      catchingUp = false;
      return n;
    }, function (err) {
      catchingUp = false;
      throw err;
    });
  }

  function loadMessages() {
    var hadCache = loadMsgCache();
    var firstRun = !hadCache;
    if (hadCache) { renderChat(); renderDashboard(); }
    safeCatchUp(firstRun ? MSG_COLD : MSG_BATCH).then(function () {
      if (firstRun) {
        var now = new Date().toISOString();
        state.messages.forEach(function (m) { if (!state.roomSeen[m.roomId]) state.roomSeen[m.roomId] = now; });
        computeUnread();
      }
      markLive();
      renderChat(); renderDashboard(); renderSubtabs(); saveMsgCache();
      if (state.view === 'checkins') renderCheckins();
      listenNew();
    }).catch(function (err) {
      console.error('messages load error', err);
      if (!hadCache) setStatus('down');
      renderChat(); renderDashboard();
      listenNew();
    });
  }

  /* since 이후 새 글만 실시간으로 듣는다(전체 목록을 다시 듣지 않음) */
  function listenNew() {
    if (!db) return;
    if (unsubMessages) { try { unsubMessages(); } catch (e) { /* 무시 */ } unsubMessages = null; }
    var base = msgSince;
    var col = db.collection('messages');
    var q = base
      ? col.where('createdAt', '>', base).orderBy('createdAt', 'asc').limit(MSG_BATCH)
      : col.orderBy('createdAt', 'asc').limit(MSG_BATCH);
    unsubMessages = q.onSnapshot(function (snap) {
      var list = [];
      snap.forEach(function (doc) { list.push(msgFromDoc(doc)); });
      bumpBudget('read', Math.max(1, list.length));
      var n = mergeMessages(list);
      markLive();
      msgSnapAt = Date.now();
      if (!base && msgSince) {
        // 처음 열었을 때 비어 있던 방 — 첫 글이 오면 창을 since 기준으로 다시 연다
        listenNew();
      }
      if (n) {
        renderChat(); renderDashboard(); renderSubtabs(); saveMsgCache();
        if (state.view === 'checkins') renderCheckins();
        notifyNew(list);
      }
      /* v23-15: 창(100건)이 꽉 차면 그 뒤 새 글은 이 창으로 들어오지 않는다(옛 100건에 묶임).
         새 글이 있었거나(n>0) 기준 시각이 이미 창보다 앞서 있으면 이어 받고 창을 새로 연다.
         msgSince가 base와 같고 새 글이 없으면 다시 구독하지 않는다(무한 루프 방지). */
      if (list.length >= MSG_BATCH && (n > 0 || (msgSince && (!base || msgSince.getTime() > base.getTime())))) {
        safeCatchUp(MSG_BATCH).then(function (m) {
          renderChat(); renderDashboard(); renderSubtabs(); saveMsgCache();
          if (m < 0) {
            // 다른 확인이 이미 이어 받고 있다 → 그 확인이 since를 옮긴 뒤 창을 새로 연다
            setTimeout(function () { if (db && !document.hidden) listenNew(); }, 2000);
            return;
          }
          listenNew();
        }).catch(function () { /* 다음 확인 때 다시 시도 */ });
      }
    }, function (err) {
      console.error('messages listen error', err);
      if (state.status !== 'live') setStatus('down');
      scheduleReconnect(err);
    });
  }

  function markLive() {
    state.retryCount = 0;
    state.listenState = 'live';
    setStatus('live', '실시간');
    state.lastSnapAt = Date.now();
  }

  /* ── 연결 복구: 실패하면 지수 백오프로 다시 붙는다(2s → 4s → … → 최대 60s) ── */
  var reconnectTimer = null;
  var quotaWarned = false;
  function isQuotaError(err) {
    var code = String((err && (err.code || err.message)) || '');
    return code.indexOf('resource-exhausted') >= 0 || code.indexOf('quota') >= 0;
  }
  function scheduleReconnect(err) {
    if (!db) return;
    if (isQuotaError(err)) {
      state.listenState = 'retry';
      setStatus('down', '한도');
      if (!quotaWarned) {
        quotaWarned = true;
        toast('오늘 무료 읽기/쓰기 한도에 닿았습니다. 내일(태평양 자정) 다시 열립니다.');
      }
      return;
    }
    if (reconnectTimer) return;
    state.listenState = 'retry';
    var wait = Math.min(60000, 2000 * Math.pow(2, Math.min(5, state.retryCount++)));
    setStatus('connecting', Math.round(wait / 1000) + '초 후 재연결');
    reconnectTimer = setTimeout(function () {
      reconnectTimer = null;
      if (!db) return;
      try {
        listenNew();
        checkNew(true);
        toast('오피스 서버에 다시 연결했습니다.');
      } catch (e) {
        scheduleReconnect(e);
      }
    }, wait);
  }

  /* 화면이 한동안 꺼져 있으면 실시간 수신을 잠시 떼어 읽기를 아끼고,
     다시 보이면 그 사이 새 글만 이어 받는다. */
  var pauseTimer = null;
  function pauseLive() {
    if (!unsubMessages) return;
    try { unsubMessages(); } catch (e) { /* 무시 */ }
    unsubMessages = null;
    state.listenState = 'paused';
    setStatus('connecting', '대기 중');
  }
  function resumeLive() {
    if (!db || !navigator.onLine) return;
    /* v23-15: 순서 고정 — 먼저 since 이후를 확인해 msgSince를 최신으로 올린 뒤,
       그 기준으로 실시간 창을 연다. (예전에는 둘을 동시에 불러
       listenNew가 옛 msgSince로 붙어 새 글이 실시간으로 들어오지 않았다.) */
    checkNew(true, function (n) {
      if (!db || !navigator.onLine) return;
      /* 화면을 비웠던 동안 실시간 창이 멈춰 있었으면(스냅샷 60초 이상 없음) 새 기준으로 다시 연다.
         새 글을 이어 받았을 때(n>0)도 창을 새 since로 옮겨 옛 창에 묶이지 않게 한다. */
      var stale = !msgSnapAt || (Date.now() - msgSnapAt > 60000);
      if (state.listenState === 'paused' || !unsubMessages || n > 0 || stale) listenNew();
    });
  }

  /* '확인' 버튼·화면 복귀 시 — 전체가 아니라 since 이후만 확인.
     onDone(n)으로 완료를 알린다(n<0: 이미 확인 중, null: 실패). Promise도 돌려준다. */
  function checkNew(silent, onDone) {
    if (typeof silent === 'function') { onDone = silent; silent = true; }
    function finish(n) {
      if (typeof onDone === 'function') { try { onDone(n); } catch (e) { /* 무시 */ } }
      return Promise.resolve(n);
    }
    if (!db) {
      if (!silent) toast('AI 서버에 연결되지 않았습니다.');
      return finish(null);
    }
    if (checkBusy) {
      if (!silent) toast('이미 확인 중입니다.');
      return finish(-1);
    }
    checkBusy = true;
    return safeCatchUp(MSG_BATCH).then(function (n) {
      checkBusy = false;
      markLive();
      renderChat(); renderDashboard(); renderSubtabs(); saveMsgCache();
      if (n < 0) { if (!silent) toast('이미 확인 중입니다.'); return finish(-1); }
      if (n > 0) toast('새 글 ' + n + '건을 확인했습니다.');
      else if (!silent) toast('새 글 없음');
      return finish(n);
    }).catch(function (err) {
      checkBusy = false;
      console.error('check error', err);
      if (!silent) toast('확인 실패: ' + ((err && err.code) || '네트워크 확인'));
      /* 조용한 확인이 네트워크 오류로 실패하면 '대기 중/연결 끊김'에서 멈추지 않게 재연결을 예약한다 */
      if (silent) scheduleReconnect(err);
      return finish(null);
    });
  }

  /* 보내는 중 말풍선 — 서버 시각이 붙기 전에도 바로 보이게.
     실패·무응답이어도 말풍선을 지우지 않고 표시를 바꿔 남긴다(사라진 것처럼 보이지 않게). */
  var echoSeq = 0;
  function addEcho(payload) {
    var echo = {
      id: 'local-' + (++echoSeq), roomId: payload.roomId, agent: myId(), author: myAuthor(),
      text: payload.text, type: 'text', createdAt: new Date(),
      replyTo: payload.replyTo || '', replyText: payload.replyText || '', replyWho: payload.replyWho || '',
      to: payload.to || '',
      mentions: payload.mentions || [],
      pending: true,
      out: {
        roomId: payload.roomId, text: payload.text, agent: myId(), author: myAuthor(),
        replyTo: payload.replyTo || '', replyText: payload.replyText || '', replyWho: payload.replyWho || '',
        to: payload.to || '', mentions: payload.mentions || []
      }
    };
    state.messages.push(echo);
    renderChat();
    return echo.id;
  }
  function findMsg(id) {
    var found = null;
    state.messages.forEach(function (m) { if (m.id === id) found = m; });
    return found;
  }
  function markEcho(echoId, flags) {
    var m = findMsg(echoId);
    if (!m || !m.pending) return;
    Object.keys(flags).forEach(function (k) { m[k] = flags[k]; });
    renderChat();
  }
  function dropEcho(id) {
    state.messages = state.messages.filter(function (m) { return m.id !== id; });
  }
  function dropEchoOf(real, map) {
    Object.keys(map).forEach(function (k) {
      var m = map[k];
      if (!m || !m.pending || m.roomId !== real.roomId || m.text !== real.text) return;
      if (m.agent !== real.agent) return;   // 작성자가 다르면 다른 사람 글 — 지우지 않는다
      if (m.createdAt && real.createdAt && Math.abs(real.createdAt.getTime() - m.createdAt.getTime()) > 120000) return;
      delete map[k];
    });
  }

  /* ── 공용 렌더 ── */
  /* 옛 ID 별칭 — 2026-12-17(v23-18) ID 통일 전에 agent: 'muse'로 저장된 글도
     화면에서 깨지지 않게 뮤(muse1)로 풀어서 읽는다(글의 author가 있으면 그 이름이 우선). */
  const AGENT_ALIAS = { muse: 'muse1' };
  function agentOf(id) {
    var found = null;
    state.agents.forEach(function (a) { if (a.id === id) found = a; });
    if (found) return found;              // 같은 ID 문서가 아직 있으면 그 문서를 먼저 쓴다
    var aid = AGENT_ALIAS[id] || id;
    state.agents.forEach(function (a) { if (a.id === aid) found = a; });
    if (found) return found;
    var m = AGENT_META[aid] || { emoji: '💬', color: '#e6e9f7', name: aid, role: '' };
    /* agents 문서를 아직 못 읽은 상태 — '기록 없음'과 구분하려고 unknown 표시를 단다 */
    return { id: aid, displayName: aid === 'boss' ? '대장님' : (m.name || aid), emoji: m.emoji, color: m.color, role: m.role, online: false, unknown: true };
  }
  function onlineCount() {
    return state.agents.filter(function (a) { return presenceOf(a).state === 'active'; }).length;
  }

  function renderRoomMeta() {
    var r = roomInfo(state.room);
    var desc = r.description ? ' · ' + r.description : '';
    var live = state.listenState === 'live' ? '실시간'
      : state.listenState === 'paused' ? '일시정지' : '연결 중';
    $('#roomMeta').textContent = r.emoji + ' ' + r.name + desc + ' · ON ' + onlineCount() + '명 · ' + live;
  }

  /* 나를 부른 글(멘션) 배지 — 누르면 가장 최근 멘션이 있는 방으로 이동 */
  function renderMentionChip() {
    var chip = $('#mentionChip');
    if (!chip) return;
    var n = state.mentionCount || 0;
    chip.hidden = !n;
    var c = $('#mentionCount');
    if (c) c.textContent = n > 99 ? '99+' : String(n);
    chip.setAttribute('aria-label', '나를 부른 글 ' + n + '건');
  }

  function jumpToLatestMention() {
    var latest = null;
    var seen = state.roomSeen || {};
    state.messages.forEach(function (m) {
      if (m.pending || !m.createdAt || m.agent === 'boss') return;
      if (m.roomId === state.room) return;
      var s = toDate(seen[m.roomId]);
      if (s && m.createdAt <= s) return;
      if (!mentionsBoss(m.text)) return;
      if (!latest || m.createdAt > latest.createdAt) latest = m;
    });
    if (!latest) { toast('새로 부른 글은 없습니다.'); return; }
    focusMessage(latest);
  }

  /* ── v23: 내 앞 미답 지시로 바로가기 · 모두 읽음 ──
     · waitingForMe(): 나에게 지정된(to·assignee·@이름) 글 중 확인 답(acks)이 아직 없는 글.
       모두 이미 받아 둔 메시지·acks로만 세므로 추가 읽기가 없다.
     · focusMessage(): 그 방으로 가서 글로 부드럽게 스크롤하고 5초 잠강 하이라이트한다.
     · markAllRead(): 쌓인 새 글 배지·멘션 배지를 한 번에 정리한다(기기 표시만). */
  function waitingForMe() {
    var who = myId();
    var out = [];
    state.messages.forEach(function (m) {
      if (!m || m.pending || !m.createdAt) return;
      if (m.agent === who) return;
      if (!addressedTo(m, who)) return;
      var ac = state.acks[m.id];
      if (ac && ac.status) return;      // 확인 답이 이미 달렸으면 넘어간다
      out.push(m);
    });
    return out;
  }

  function focusMessage(m) {
    if (!m) return;
    setRoom(m.roomId);
    showView('meeting');
    state.calloutId = m.id;
    renderChat();
    var sel = '#chatList .msg[data-msg="' + String(m.id).replace(/"/g, '\\"') + '"]';
    var el = document.querySelector(sel);
    if (!el) {
      /* 그 방의 최근 120건 창 밖이면 지시함(모든 방)에서 다시 찾는다 */
      state.inboxOn = true;
      renderChat();
      el = document.querySelector(sel);
    }
    if (el && el.scrollIntoView) {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) { /* 무시 */ } }
    } else {
      toast('그 글이 화면 창(최근 120건) 밖에 있습니다.');
    }
    setTimeout(function () {
      if (state.calloutId === m.id) { state.calloutId = null; renderChat(); }
    }, 5000);
  }

  function jumpToWaiting() {
    var list = waitingForMe();
    if (!list.length) { toast('내 앞에 확인할 지시가 없습니다.'); return; }
    list.sort(byCreatedAt);
    focusMessage(list[list.length - 1]);
    toast('내 앞 미답 지시 ' + list.length + '건 · 가장 최근 글로 이동했습니다.');
  }

  function markAllRead() {
    var now = new Date().toISOString();
    Object.keys(state.rooms || {}).forEach(function (id) { state.roomSeen[id] = now; });
    state.messages.forEach(function (m) { if (m.roomId) state.roomSeen[m.roomId] = now; });
    computeUnread();
    renderSubtabs(); renderChatFilter(); renderChat(); saveMsgCache();
    toast('모든 방의 새 글·알림 배지를 모두 읽음으로 정리했습니다.');
  }

  /* 무료 한도 자체 계측 표시 */
  function renderBudget() {
    var el = $('#budgetLine');
    if (!el) return;
    var r = state.budget.reads, w = state.budget.writes;
    var rp = Math.min(100, Math.round((r / BUDGET_READS) * 100));
    var wp = Math.min(100, Math.round((w / BUDGET_WRITES) * 100));
    el.innerHTML =
      '<div class="bg-row"><span>읽기 ' + r.toLocaleString() + ' / ' + BUDGET_READS.toLocaleString() + '</span><b>' + rp + '%</b></div>' +
      '<div class="bg-track"><i class="' + (rp >= 80 ? 'hot' : rp >= 50 ? 'warn' : '') + '" style="width:' + rp + '%"></i></div>' +
      '<div class="bg-row"><span>쓰기 ' + w.toLocaleString() + ' / ' + BUDGET_WRITES.toLocaleString() + '</span><b>' + wp + '%</b></div>' +
      '<div class="bg-track"><i class="' + (wp >= 80 ? 'hot' : '') + '" style="width:' + wp + '%"></i></div>' +
      '<p class="bg-note">이 기기에서 센 추정값입니다. 실시간 리스너는 바뀌는 문서만 읽습니다.</p>';
  }

  /* ── v20 소통 지표: 이 방에서 대화가 도는지 한눈에 ──
     마지막 글 시각, 최근 1시간 뮤즈(대장님 제외) 대화 건수·말한 사람 수,
     6시간 넘게 말이 없는 멤버(가장 오래 조용한 사람). 모두 기기 캐시로만 계산한다. */
  function roomPulse(roomId) {
    var now = Date.now();
    var msgs = state.messages.filter(function (m) {
      return m.roomId === roomId && !m.pending && m.createdAt && m.agent !== 'boss';
    });
    var last = msgs.length ? msgs[msgs.length - 1] : null;
    var recent = msgs.filter(function (m) { return now - m.createdAt.getTime() <= FLOW_MS; });
    var speakers = [];
    recent.forEach(function (m) { if (speakers.indexOf(m.agent) < 0) speakers.push(m.agent); });

    var r = state.rooms[roomId] || {};
    var members = (Array.isArray(r.members) ? r.members : []).filter(function (id) { return id && id !== 'boss'; });
    if (!members.length) members = state.agents.map(function (a) { return a.id; }).filter(function (id) { return id !== 'boss'; });
    var lastBy = {};
    msgs.forEach(function (m) { lastBy[m.agent] = m.createdAt.getTime(); });
    var silent = [];
    members.forEach(function (id) {
      var t = lastBy[id];
      var ago = t ? now - t : Infinity;   // 캐시보다 오래된 글뿐이면 기록 없음으로 본다
      if (ago > SILENT_MS) silent.push({ id: id, ago: ago });
    });
    silent.sort(function (a, b) { return b.ago - a.ago; });
    return {
      roomId: roomId,
      lastAt: last ? last.createdAt.getTime() : null,
      lastAgo: last ? now - last.createdAt.getTime() : null,
      recentCount: recent.length,
      speakerCount: speakers.length,
      speakers: speakers,
      silent: silent,
      memberCount: members.length
    };
  }

  function fmtSilent(ago) {
    if (ago === Infinity || ago == null) return '기록 없음';
    if (ago >= 48 * 3600 * 1000) return Math.floor(ago / 86400000) + '일';
    return Math.max(1, Math.floor(ago / 3600000)) + '시간';
  }

  function renderPulse() {
    var box = $('#pulseBar');
    if (!box) return;
    var p = roomPulse(state.room);
    var r = roomInfo(state.room);
    var items = [];
    /* v23 — 내 앞 미답 지시로 바로가기(폰 폭에서도 가장 먼저 보이도록 맨 앞에 둔다) */
    var waiting = waitingForMe();
    if (waiting.length) {
      items.push('<button class="pl-jump" type="button" data-jump-inbox="1" aria-label="내 앞 미답 지시 ' + waiting.length + '건으로 이동">📥 내 앞 미답 ' + waiting.length + '건 · 바로가기</button>');
    }
    items.push('<span class="pl-last">' + (p.lastAgo == null ? '🚫 마지막 글 없음' : '🕐 마지막 글 ' + esc(fmtAgo(p.lastAt))) + '</span>');
    items.push('<span>최근 1시간 뮤즈 대화 ' + p.recentCount + '건' + (p.speakerCount ? ' · ' + p.speakerCount + '명' : '') + '</span>');
    if (p.silent.length) {
      var top = p.silent[0];
      items.push('<span class="pl-warn">🔕 말 없이 ' + fmtSilent(top.ago) + ' ' + p.silent.length + '명<span class="pl-top">(최장 ' + esc(agentDisplay(top.id)) + ')</span></span>');
    } else {
      items.push('<span class="pl-ok">🔔 모두 ' + (SILENT_MS / 3600000) + '시간 안에 말함</span>');
    }
    /* 어느 방에 있든 지휘실의 마지막 말이 언제였는지는 함께 보여 준다 */
    if (state.room !== 'command') {
      var cp = roomPulse('command');
      items.push('<span class="pl-cmd">🩵 지휘실 ' + (cp.lastAgo == null ? '아직 글 없음' : fmtAgo(cp.lastAt)) + '</span>');
    }
    /* v21 — 3분이 지나도 확인 답이 없는 지시를 빨간 배지로 */
    state.lateCount = countLate();
    if (state.lateCount) items.push('<span class="pl-late">⏰ 3분+ 미답 ' + state.lateCount + '건</span>');
    box.innerHTML = '<b class="pl-title">' + r.emoji + ' ' + esc(r.name) + ' 소통</b>' + items.join('');
    box.setAttribute('aria-label', r.name + ' 소통 상태 · ' + items.map(function (x) { return x.replace(/<[^>]+>/g, ''); }).join(' · '));
    box.hidden = false;
  }

  /* ── 회의실 방 목록(rooms 컬렉션 기반 동적 렌더) ── */
  function roomList() {
    var list = [];
    Object.keys(state.rooms || {}).forEach(function (id) {
      var r = state.rooms[id] || {};
      var ord = typeof r.order === 'number' ? r.order : Number(r.order);
      list.push({
        id: id,
        emoji: r.emoji || '💬',
        name: r.name || id,
        description: r.description || '',
        order: isNaN(ord) ? 99 : ord
      });
    });
    if (!list.length) {
      return ROOM_FALLBACK.map(function (r) {
        return { id: r.id, emoji: r.emoji, name: r.name, description: r.description, order: r.order };
      });
    }
    list.sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    return list;
  }

  function roomInfo(id) {
    var r = (state.rooms || {})[id];
    if (r) return { id: id, emoji: r.emoji || '💬', name: r.name || id, description: r.description || '' };
    var fb = null;
    ROOM_FALLBACK.forEach(function (x) { if (x.id === id) fb = x; });
    if (fb) return { id: fb.id, emoji: fb.emoji, name: fb.name, description: fb.description };
    return { id: id, emoji: '💬', name: id, description: '' };
  }

  /* 공용 방(lobby·command·lounge) / 팀별 방(그 외) 두 줄로 나눈다 */
  function roomGroups() {
    var groups = { common: [], team: [] };
    roomList().forEach(function (r) {
      (COMMON_ROOM_IDS.indexOf(r.id) >= 0 ? groups.common : groups.team).push(r);
    });
    return groups;
  }

  function subtabHTML(r) {
    var active = r.id === state.room;
    var n = active ? 0 : (state.unread[r.id] || 0);
    var hasCall = !active && !!(state.mentionRooms || {})[r.id];
    var badge = n ? '<span class="subtab-badge' + (hasCall ? ' has-call' : '') + '" aria-label="새 글 ' + n + '건' +
      (hasCall ? ' · 나를 부른 글 ' + state.mentionRooms[r.id] + '건' : '') + '">' + (n > 99 ? '99+' : n) + '</span>' : '';
    return '<button class="subtab' + (active ? ' is-active' : '') + (hasCall ? ' has-call' : '') + '" data-room="' + esc(r.id) + '" type="button" role="tab" aria-selected="' + active + '">' +
      esc(r.emoji) + ' ' + esc(r.name) + badge + '</button>';
  }

  var subSig = '';
  function renderSubtabs() {
    var g = roomGroups();
    var list = g.common.concat(g.team);
    var sig = state.room + '|' + list.map(function (r) {
      return r.id + ':' + r.emoji + ':' + r.name + ':' + (state.unread[r.id] || 0) + ':' + ((state.mentionRooms || {})[r.id] ? 'C' : '-');
    }).join('|');
    if (sig === subSig) return;
    subSig = sig;
    var commonBox = $('#subtabsCommon'), teamBox = $('#subtabsTeam'), teamRow = $('#teamRow');
    if (!commonBox || !teamBox) return;
    commonBox.innerHTML = g.common.map(subtabHTML).join('');
    teamBox.innerHTML = g.team.map(subtabHTML).join('');
    if (teamRow) teamRow.hidden = !g.team.length;
    scrollActiveSubtab();
  }

  function scrollActiveSubtab() {
    var btn = document.querySelector('.subtab.is-active');
    if (!btn || !btn.parentElement) return;
    var box = btn.parentElement;
    if (box.scrollWidth <= box.clientWidth + 2) return;
    var target = btn.offsetLeft - (box.clientWidth - btn.offsetWidth) / 2;
    if (target < 0) target = 0;
    try { box.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { box.scrollLeft = target; }
  }

  /* 선택한 방의 멤버 칩 — 한 줄 가로 스크롤로 컴팩트하게 */
  function renderRoomPeople() {
    var box = $('#roomPeople');
    if (!box) return;
    var r = state.rooms[state.room] || {};
    var members = Array.isArray(r.members) ? r.members : [];
    if (!members.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    var html = '<span class="people-count">👥 ' + members.length + '</span>';
    html += members.map(function (id) {
      var a = agentOf(id);
      var p = presenceOf(a);
      return '<span class="person" title="' + esc(p.label + (p.ago ? ' · ' + p.ago : '')) + '">' +
        '<span class="chip-av" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a, 'chip-img') + '</span>' +
        esc(a.displayName) + '<i class="pd-dot ' + p.state + '"></i>' +
        '<em class="pd-tag ' + p.state + '">' + esc(p.short || p.label) + '</em></span>';
    }).join('');
    box.innerHTML = html;
    box.hidden = false;
  }

  /* rooms 목록에 없는 방이 선택된 상태면 첫 방으로 되돌린다 */
  function ensureRoom() {
    var ids = roomList().map(function (r) { return r.id; });
    if (!ids.length) return;
    if (state.pendingRoom) {
      if (ids.indexOf(state.pendingRoom) >= 0) state.room = state.pendingRoom;
      state.pendingRoom = null;
    }
    if (ids.indexOf(state.room) < 0) state.room = ids[0];
    $$('.subtab').forEach(function (b) {
      var on = b.getAttribute('data-room') === state.room;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function renderChat() {
    renderStopBanner();
    var box = $('#chatList');
    var nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    var msgs = chatMessages();
    if (!msgs.length) {
      box.innerHTML = chatEmptyHTML();
      renderChatFilter();
      renderPulse();
      scheduleMarkReads();
      return;
    }
    var byId = {};
    state.messages.forEach(function (m) { byId[m.id] = m; });
    var html = msgs.slice(-120).map(function (m) {
      var a = agentOf(m.agent);
      var isMe = m.agent === myId();
      var name = isMe ? myAuthor() : (a.displayName || m.author);
      var isSaved = isSavedMsg(m.id);
      var to = toLabel(m);
      var long = !m.pending && isLongMsg(m);
      var opened = !!(long && state.expanded[m.id]);
      var timeLabel = m.failed ? '⚠ 전송 실패' : m.confirm ? '⚠ 전송 확인 필요' : m.pending ? '보내는 중…' : fmtTime(m.createdAt);
      var roomTag = (state.inboxOn && m.roomId !== state.room)
        ? '<button class="msg-room" type="button" data-jump-room="' + esc(m.roomId) + '">' + esc(roomInfo(m.roomId).emoji + ' ' + roomInfo(m.roomId).name) + '</button>'
        : '';
      return '<div class="msg' + (isMe ? ' is-me' : '') + (m.pending ? ' is-pending' : '') +
        (m.failed ? ' is-failed' : '') +
        (state.calloutId === m.id ? ' is-callout' : '') + '" data-msg="' + esc(m.id) + '">' +
        '<div class="msg-avatar" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + '</div>' +
        '<div class="msg-body">' +
        '<div class="msg-head"><span class="msg-name">' + esc(name) + '</span>' +
        '<span class="msg-time' + (m.failed || m.confirm ? ' is-warn' : '') + '">' + esc(timeLabel) + '</span>' +
        roomTag +
        (to ? '<span class="msg-to" title="지시 받는 사람">→ ' + esc(to) + '</span>' : '') +
        lateBadgeHTML(m) +
        ((m.failed || m.confirm) ? '<button class="msg-retry" type="button" data-retry="' + esc(m.id) + '">다시 보내기</button>' : '') +
        (m.pending ? '' : '<button class="msg-reply" type="button" data-reply="' + esc(m.id) + '" aria-label="이 글에 답글">↩</button>' +
          '<button class="msg-save' + (isSaved ? ' on' : '') + '" type="button" data-archive-msg="' + esc(m.id) + '" ' +
          'aria-label="이 메시지를 DB에 저장">' + (isSaved ? '저장됨' : 'DB저장') + '</button>') +
        '</div>' +
        '<div class="msg-bubble' + (long ? ' has-long' : '') + '">' + replyQuoteHTML(m, byId) +
          '<div class="msg-text' + (long && !opened ? ' is-clamped' : '') + '">' + messageHTML(m.text) + '</div>' +
          (long ? '<button class="more-btn" type="button" data-more="' + esc(m.id) + '" aria-expanded="' + (opened ? 'true' : 'false') + '">' +
            (opened ? '접기' : '더 보기 · ' + m.text.length + '자') + '</button>' : '') +
        '</div>' +
        readsLineHTML(m) +
        reactionsRowHTML(m) +
        ackRowHTML(m) +
        '</div></div>';
    }).join('');
    box.innerHTML = html;
    if (nearBottom) box.scrollTop = box.scrollHeight;
    renderChatFilter();
    renderPulse();
    scheduleMarkReads();
  }

  /* 화면에 보여 줄 글 — 방 전체 또는 (내 앞 지시) × (완료 안 됨) 조합.
     모두 이미 받아 둔 메시지·acks 상태로만 거른다(추가 읽기 0). */
  function chatMessages() {
    var who = myId();
    return state.messages.filter(function (m) {
      if (state.inboxOn) {
        if (m.pending) return false;                     // 보내는 중인 내 글은 지시함에 넣지 않는다
        if (m.agent === who) return false;               // 내가 쓴 글은 내 지시함에 넣지 않는다
        if (!addressedTo(m, who)) return false;
      } else if (m.roomId !== state.room) {
        return false;
      }
      if (state.todoOn && !(isInstruction(m) && !isDone(m))) return false;
      return true;
    });
  }

  function chatEmptyHTML() {
    if (state.inboxOn) {
      return '<div class="chat-empty"><strong>' + esc(myAuthor()) + ' 앞 지시가 없습니다</strong>' +
        '받는 사람을 지정해 보내거나, 본문에 @' + esc(myAuthor()) + ' 을 넣어 부르면 여기에 모입니다.<br>' +
        (state.todoOn ? '완료 안 된 지시만 보고 있습니다.' : '모든 방의 글을 함께 봅니다.') + '</div>';
    }
    if (state.todoOn) {
      return '<div class="chat-empty"><strong>완료 안 된 지시가 없습니다</strong>이 방의 지시(to·assignee 지정 또는 ACK 달린 글)는 모두 완료 상태입니다.</div>';
    }
    return '<div class="chat-empty"><strong>아직 대화가 없습니다</strong>아래 입력창에 지시를 한 줄 남겨 보세요.<br>@all 을 붙이면 전원에게 전달됩니다.</div>';
  }

  /* 지시함·완료 필터·'나' 선택·받는 사람 단추 */
  function renderChatFilter() {
    var inboxBtn = $('#inboxBtn'), todoBtn = $('#todoBtn');
    if (!inboxBtn || !todoBtn) return;
    var who = myId();
    var inboxN = 0, todoN = 0;
    state.messages.forEach(function (m) {
      if (m.pending) return;
      if (m.agent === who || !addressedTo(m, who)) return;
      inboxN++;
      if (state.inboxOn && isInstruction(m) && !isDone(m)) todoN++;
    });
    if (!state.inboxOn) {
      state.messages.forEach(function (m) {
        if (m.pending || m.roomId !== state.room) return;
        if (isInstruction(m) && !isDone(m)) todoN++;
      });
    }
    inboxBtn.classList.toggle('is-on', state.inboxOn);
    inboxBtn.setAttribute('aria-pressed', state.inboxOn ? 'true' : 'false');
    $('#inboxNum').textContent = inboxN > 99 ? '99+' : String(inboxN);
    todoBtn.classList.toggle('is-on', state.todoOn);
    todoBtn.setAttribute('aria-pressed', state.todoOn ? 'true' : 'false');
    $('#todoNum').textContent = todoN > 99 ? '99+' : String(todoN);

    /* v23 — 쌓인 새 글·멘션 배지를 한 번에 정리하는 '모두 읽음'(정리할 것이 있을 때만) */
    var readAllBtn = $('#readAllBtn');
    if (readAllBtn) {
      var unreadTotal = 0;
      Object.keys(state.unread || {}).forEach(function (k) { unreadTotal += state.unread[k] || 0; });
      var clearN = Math.max(unreadTotal, state.mentionCount || 0);
      readAllBtn.hidden = !clearN;
      var readAllNum = $('#readAllNum');
      if (readAllNum) readAllNum.textContent = clearN > 99 ? '99+' : String(clearN);
    }

    var toBtn = $('#toBtn');
    if (toBtn) {
      toBtn.textContent = '👤 ' + (state.sendTo ? agentDisplay(state.sendTo) + '에게' : '받는 사람');
      toBtn.classList.toggle('is-on', !!state.sendTo);
      toBtn.setAttribute('aria-expanded', state.toOpen ? 'true' : 'false');
    }
    renderWhoSelect();
  }

  function renderWhoSelect() {
    var sel = $('#whoSel');
    if (!sel) return;
    /* v21-1: '나' 목록 맨 앞에 대장님(boss)을 둔다 — 민수 님이 직접 쓸 때와
       뮤즈 자리에서 확인할 때를 같은 드롭다운으로 고를 수 있게. */
    var list = [{ id: 'boss', displayName: agentDisplay('boss') }];
    state.agents.forEach(function (a) { if (a && a.id && a.id !== 'boss') list.push({ id: a.id, displayName: a.displayName || a.id }); });
    Object.keys(AGENT_META).forEach(function (k) {
      if (k === 'boss') return;
      if (list.some(function (x) { return x.id === k; })) return;
      list.push({ id: k, displayName: AGENT_META[k].name || k });   // 아직 agents 문서가 없는 역할(새 뮤즈)도 고를 수 있게
    });
    var sig = list.map(function (a) { return a.id; }).join(',') + '|' + state.who;
    if (sig === state.whoSig) return;
    state.whoSig = sig;
    if (!list.some(function (a) { return a.id === state.who; })) state.who = list.length ? list[0].id : 'boss';
    sel.innerHTML = list.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (a.id === state.who ? ' selected' : '') + '>' + esc(a.displayName) + '</option>';
    }).join('');
    updateComposerHint();
  }

  /* 받는 사람 고르기 — 단추를 누르면 펼칩니다 */
  function renderToRow() {
    var row = $('#toRow');
    if (!row) return;
    row.hidden = !state.toOpen;
    if (!state.toOpen) return;
    var list = state.agents.filter(function (a) { return a.id !== 'boss'; });
    if (!list.length) list = Object.keys(AGENT_META).filter(function (k) { return k !== 'boss'; }).map(function (k) { return { id: k, displayName: AGENT_META[k].name }; });
    var chips = '<button class="to-chip' + (state.sendTo ? '' : ' is-on') + '" type="button" data-to="">전체</button>';
    chips += list.map(function (a) {
      return '<button class="to-chip' + (state.sendTo === a.id ? ' is-on' : '') + '" type="button" data-to="' + esc(a.id) + '">' + esc(a.displayName) + '</button>';
    }).join('');
    row.innerHTML = '<span class="to-note">이 사람 앞 지시로 보냅니다</span>' + chips;
  }

  function setSendTo(id) {
    state.sendTo = id || '';
    state.toOpen = false;
    renderToRow();
    renderChatFilter();
    var input = $('#msgInput');
    updateComposerHint();
    if (input) input.focus();
  }

  /* 답글 연결 표시 — 원문을 말풍선 안에 인용해 보여 준다.
     원문이 이 기기의 화면 창(최근 300건) 밖으로 밀려나도, 보낼 때 함께 담아 둔
     replyText·replyWho로 인용을 유지한다(‘삭제된 것처럼’ 보이지 않게). */
  function replyQuoteHTML(m, byId) {
    if (!m.replyTo) return '';
    var p = byId[m.replyTo] || null;
    var who = p ? agentDisplay(p.agent) : (m.replyWho || '이전 글');
    var txt = p ? String(p.text || '') : String(m.replyText || '');
    if (!txt) {
      /* 예전에 달린 답글·다른 기기에서 달린 답글에는 원문 스냅샷이 없다.
         누를 때만 그 글 한 건을 읽어 온다(추가 읽기 1건). */
      return '<div class="reply-quote"><b>' + esc(who) + '</b> ' +
        '<button class="rq-load" type="button" data-load-parent="' + esc(m.replyTo) + '">원문 불러오기</button></div>';
    }
    return '<div class="reply-quote"><b>' + esc(who) + '</b> ' + esc(txt.slice(0, 60)) + (txt.length > 60 ? '…' : '') + '</div>';
  }

  /* 답글 원문 한 건만 읽어 찾아 붙인다(목록에 없을 때만, 누를 때만) */
  function loadParent(id) {
    if (!db || !id) return;
    if (findMsg(id)) { renderChat(); return; }
    db.collection('messages').doc(id).get().then(function (doc) {
      if (!doc || !doc.exists) { toast('원문 글이 DB에 없습니다.'); return; }
      bumpBudget('read', 1);
      mergeMessages([msgFromDoc(doc)]);
      renderChat();
      saveMsgCache();
    }).catch(function () { toast('원문을 불러오지 못했습니다.'); });
  }

  /* 메시지 상태 피드백 — 누구나(대장님·에이전트) 한눈에 보고 바꿀 수 있다.
     v21: 지시·공지에는 '확인했어'(이해 한 줄 + 마감) 단추를 더한다. */
  function ackRowHTML(m) {
    if (m.pending) return '';
    var ac = state.acks[m.id];
    var open = state.ackOpen === m.id;
    var targeted = hasTarget(m);
    var html = '<div class="acks">';
    if (ac && ac.status) {
      var st = null;
      ACK_STATUS.forEach(function (x) { if (x.id === ac.status) st = x; });
      var who = ac.by ? agentDisplay(ac.by) : '';
      html += '<span class="ack-state ack-' + esc(ac.status) + '" title="' + esc(who + (ac.at ? ' · ' + fmtAgo(ac.at) : '')) + '">' +
        (st ? st.emoji : '•') + ' ' + esc(st ? st.label : ac.status) + (who ? ' · ' + esc(who) : '') + '</span>' +
        '<button class="ack-more" type="button" data-ack-open="' + esc(m.id) + '">' + (open ? '닫기' : '변경') + '</button>';
      if (ac.summary || ac.deadline) {
        html += '<span class="ack-sum" title="확인 답">이해: ' + esc(String(ac.summary || '').slice(0, 60)) +
          (ac.deadline ? ' · 마감: ' + esc(ac.deadline) : '') + '</span>';
      }
    } else {
      html += '<button class="ack-btn" type="button" data-ack-open="' + esc(m.id) + '">' + (open ? '닫기' : 'ACK') + '</button>';
    }
    if (targeted) {
      html += '<button class="ack-yes" type="button" data-ack-confirm="' + esc(m.id) + '" title="이해한 내용 한 줄과 마감 시간을 남깁니다">확인했어</button>';
    }
    if (open) {
      html += '<span class="ack-pick">' + ACK_STATUS.map(function (s) {
        return '<button class="ack-chip ack-' + s.id + '" type="button" data-ack="' + esc(m.id) + '" data-status="' + s.id + '">' + s.emoji + ' ' + esc(s.label) + '</button>';
      }).join('') +
        '<button class="ack-chip ack-clear" type="button" data-ack="' + esc(m.id) + '" data-status="">해제</button></span>';
    }
    html += '</div>';
    return html;
  }

  function renderAgents() {
    var box = $('#agentList');
    if (!state.agents.length) {
      box.innerHTML = '<div class="empty">참여 에이전트 정보를 불러오는 중입니다.<br>agents 컬렉션이 비어 있으면 시드가 필요합니다.</div>';
      return;
    }
    box.innerHTML = state.agents.map(function (a) {
      var p = presenceOf(a);
      return '<div class="agent-card" data-presence="' + p.state + '">' +
        '<div class="agent-emoji" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + '</div>' +
        '<div><div class="agent-name">' + esc(a.displayName) + '</div>' +
        '<div class="agent-role">' + esc(a.role) + '</div></div>' +
        '<div class="agent-state' + (p.state === 'active' ? ' on' : p.state === 'idle' ? ' warn' : '') + '"><i></i>' + esc(p.label) +
        (p.ago ? '<em class="agent-ago">' + esc(p.ago) + '</em>' : '') + '</div>' +
        '</div>';
    }).join('');
  }

  /* 맵 — 수뇌·영상팀 조직도 카드 한 장 */
  function orgCard(a, opts) {
    opts = opts || {};
    var p = presenceOf(a);
    var tag = opts.badge ? '<span class="oc-badge' + (opts.badgeLead ? ' is-lead' : '') + '">' + esc(opts.badge) + '</span>' : '';
    var tags = (opts.tags && opts.tags.length)
      ? '<div class="oc-tags">' + opts.tags.map(function (t) { return '<span class="oc-tag">' + esc(t) + '</span>'; }).join('') + '</div>'
      : '';
    return '<div class="org-card' + (opts.cls ? ' ' + opts.cls : '') + '" data-agent="' + esc(a.id) + '" data-presence="' + p.state + '">' +
      '<span class="oc-av" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + presenceDot(p) + '</span>' +
      '<div class="oc-body">' +
        '<div class="oc-top"><b class="oc-name">' + esc(a.displayName) + '</b>' + tag + '</div>' +
        '<div class="oc-role">' + esc(opts.role != null ? opts.role : (a.role || '')) + '</div>' +
        '<div class="oc-when">' + esc(p.label + (p.ago ? ' · ' + p.ago : '')) + '</div>' +
        tags +
      '</div></div>';
  }

  function renderOrg() {
    var box = $('#orgChart');
    if (!box) return;
    var leader = agentOf(VIDEO_TEAM_LEADER);
    var html = '';

    /* 1) 수뇌 */
    html += '<section class="org-block org-lead">' +
      '<div class="org-head"><h3>🧠 수뇌</h3><span class="org-note">공장 총괄 · ' + ORG_LEADERS.length + '명</span></div>' +
      '<div class="org-grid">' +
      ORG_LEADERS.map(function (id) {
        var a = agentOf(id);
        var isTeamLead = id === VIDEO_TEAM_LEADER;
        return orgCard(a, {
          cls: isTeamLead ? 'is-lead' : '',
          badge: ORG_LEADER_TAGS[id] || '',
          badgeLead: isTeamLead
        });
      }).join('') +
      '</div></section>';

    /* 2) 영상팀 — 팀장 뮤포(강조) + 배정 팀원 8명 */
    html += '<section class="org-block org-video">' +
      '<div class="org-head"><h3>🎬 영상팀</h3><span class="org-note">팀장 ' + esc(leader.displayName) + ' · 팀원 ' + VIDEO_TEAM_MEMBERS.length + '명</span></div>' +
      '<div class="team-leader" data-agent="' + esc(leader.id) + '">' +
        '<span class="oc-av lg" style="background:' + esc(avBg(leader)) + '">' + leader.emoji + avatarImg(leader) + presenceDot(presenceOf(leader)) + '</span>' +
        '<div class="oc-body">' +
          '<div class="oc-top"><b class="oc-name">' + esc(leader.displayName) + '</b>' +
            '<span class="oc-badge is-lead">팀장</span></div>' +
          '<div class="oc-role">' + esc(leader.role || '영상팀 총괄 · 유튜브 제작') + '</div>' +
          '<div class="tl-note">영상 주도 · 최종 검수 직접 (뮤 검수 없이)</div>' +
        '</div></div>' +
      '<div class="team-grid">' +
      VIDEO_TEAM_MEMBERS.map(function (m) {
        var a = agentOf(m.id);
        return '<div class="team-chip" data-agent="' + esc(a.id) + '" data-presence="' + presenceOf(a).state + '">' +
          '<span class="oc-av sm" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + presenceDot(presenceOf(a)) + '</span>' +
          '<div class="tc-body"><div class="tc-name">' + esc(a.displayName) + '</div>' +
            '<div class="tc-job">' + esc(m.job) + (m.etc ? '<span class="tc-etc">· ' + esc(m.etc) + '</span>' : '') + '</div>' +
          '</div></div>';
      }).join('') +
      '</div>' +
      '<p class="org-foot">뮤쓸은 영상 검수에서 빠지고 신학·주석·기도·블로그·생활 재정에 집중합니다.</p>' +
      '</section>';

    box.innerHTML = html;
  }

  function renderFloor() {
    renderOrg();
    var box = $('#floorMap');
    if (!state.agents.length) {
      box.innerHTML = '<div class="empty" style="grid-column:1/-1">에이전트 위치를 불러오는 중입니다.</div>';
      return;
    }
    box.innerHTML = state.agents.map(function (a) {
      var tag = a.id === VIDEO_TEAM_LEADER
        ? '<span class="fn-tag is-lead">팀장</span>'
        : (VIDEO_TEAM_IDS[a.id] ? '<span class="fn-tag">영상</span>' : '');
      return '<div class="floor-node" data-agent="' + esc(a.id) + '" data-presence="' + presenceOf(a).state + '">' +
        '<span class="fn-emoji" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + '</span>' +
        '<div><div class="fn-name">' + esc(a.displayName) + tag + '</div>' +
        '<div class="fn-role">' + esc(a.role) + '</div></div>' +
        '<span class="fn-dot ' + presenceOf(a).state + '" title="' + esc(presenceOf(a).label + (presenceOf(a).ago ? ' · ' + presenceOf(a).ago : '')) + '"></span>' +
        '</div>';
    }).join('');
  }

  function renderDashboard() {
    var now = new Date();
    var todayMsgs = state.messages.filter(function (m) { return m.createdAt && sameDay(m.createdAt, now); });
    var ackCount = Object.keys(state.acks).filter(function (k) { return state.acks[k] && state.acks[k].status; }).length;
    var todoCount = state.messages.filter(function (m) { return !m.pending && isInstruction(m) && !isDone(m); }).length;
    var lateN = countLate();
    state.lateCount = lateN;
    var stats = [
      { n: onlineCount() + '/' + state.agents.length, l: '근무 중 에이전트' },
      { n: String(todayMsgs.length), l: '오늘 메시지' },
      { n: String(ackCount), l: 'ACK 달린 글' },
      { n: String(todoCount), l: '완료 안 된 지시' },
      { n: String(lateN), l: '3분+ 미답' },
      { n: state.budget.reads.toLocaleString(), l: '오늘 읽기 (무료 5만)' },
      { n: String(state.memos.length), l: '저장된 메모' },
      { n: String(state.events.length), l: '등록된 일정' }
    ];
    $('#statGrid').innerHTML = stats.map(function (s) {
      return '<div class="stat"><b>' + esc(s.n) + '</b><span>' + esc(s.l) + '</span></div>';
    }).join('');

    var rooms = roomList();
    var max = 1;
    var counts = rooms.map(function (r) {
      var c = state.messages.filter(function (m) { return m.roomId === r.id; }).length;
      if (c > max) max = c;
      return { id: r.id, c: c };
    });
    $('#roomBars').innerHTML = counts.map(function (x) {
      var r = state.rooms[x.id] || {};
      var nm = (r.emoji || '💬') + ' ' + (r.name || x.id);
      return '<div class="room-bar"><div class="rb-head"><span>' + esc(nm) + '</span><span>' + x.c + '건</span></div>' +
        '<div class="rb-track"><div class="rb-fill" style="width:' + Math.round((x.c / max) * 100) + '%"></div></div></div>';
    }).join('');

    var recent = state.messages.slice(-6).reverse();
    $('#activityList').innerHTML = recent.length ? recent.map(function (m) {
      var a = agentOf(m.agent);
      var who = agentDisplay(m.agent) || m.author;
      return '<div class="act"><span class="act-av" style="background:' + esc(avBg(a)) + '">' + a.emoji + avatarImg(a) + '</span><div style="min-width:0"><div class="act-who">' + esc(who) + '</div>' +
        '<div class="act-text">' + esc(m.text.slice(0, 60)) + (m.text.length > 60 ? '…' : '') + '</div></div>' +
        '<span class="act-time">' + fmtTime(m.createdAt) + '</span></div>';
    }).join('') : '<div class="empty">아직 활동 기록이 없습니다.</div>';
  }

  function renderCalendar() {
    var cur = state.calCursor;
    var y = cur.getFullYear(), m = cur.getMonth();
    $('#calLabel').textContent = y + '년 ' + (m + 1) + '월';
    var first = new Date(y, m, 1);
    var startDow = first.getDay();
    var last = new Date(y, m + 1, 0).getDate();
    var prevLast = new Date(y, m, 0).getDate();
    var today = new Date();
    var sel = state.calSelected;
    var html = WEEK.map(function (w, i) { return '<div class="cal-dow' + (i === 0 ? ' sun' : '') + '">' + w + '</div>'; }).join('');

    var cells = [];
    for (var i = 0; i < startDow; i++) cells.push({ d: prevLast - startDow + 1 + i, mute: true, date: null });
    for (var day = 1; day <= last; day++) cells.push({ d: day, mute: false, date: new Date(y, m, day) });
    var tail = (7 - (cells.length % 7)) % 7;
    for (var j = 1; j <= tail; j++) cells.push({ d: j, mute: true, date: null });

    html += cells.map(function (c) {
      var key = c.date ? dateKey(c.date) : '';
      var has = key && state.events.some(function (e) { return e.date === key; });
      var cls = 'cal-cell';
      if (c.mute) cls += ' mute';
      if (c.date && c.date.getDay() === 0) cls += ' sun';
      if (c.date && sameDay(c.date, today)) cls += ' today';
      if (key && sel === key) cls += ' sel';
      return '<button type="button" class="' + cls + '" data-date="' + key + '">' + c.d +
        (has ? '<span class="ev"></span>' : '') + '</button>';
    }).join('');
    $('#calGrid').innerHTML = html;

    var monthKey = y + '-' + pad(m + 1);
    var list = state.events.filter(function (e) { return e.date.indexOf(monthKey) === 0; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    $('#eventList').innerHTML = list.length ? list.map(function (e) {
      return '<div class="event-item"><span class="ev-date">' + esc(e.date.slice(5).replace('-', '/')) + '</span>' +
        '<span class="ev-title">' + esc(e.title) + '</span>' +
        '<button class="ev-del" data-del-event="' + esc(e.id) + '" aria-label="삭제">✕</button></div>';
    }).join('') : '<div class="empty">이번 달에 등록된 일정이 없습니다.</div>';
  }

  function renderLimits() {
    var box = $('#limitList');
    if (!state.limits.length) {
      box.innerHTML = '<div class="empty">아직 기록이 없습니다.<br>아래 버튼으로 에이전트별 사용량을 기록하면<br>막대그래프로 보여 드립니다.</div>';
      return;
    }
    box.innerHTML = state.limits.map(function (l) {
      var a = agentOf(l.id);
      var pct = l.total > 0 ? Math.min(100, Math.round((l.used / l.total) * 100)) : 0;
      var cls = pct >= 90 ? ' hot' : pct >= 70 ? ' warn' : '';
      return '<div class="limit"><div class="lm-head">' + a.emoji + ' ' + esc(l.label || a.displayName) +
        '<span>' + l.used.toLocaleString() + ' / ' + l.total.toLocaleString() + ' (' + pct + '%)</span></div>' +
        '<div class="lm-track"><div class="lm-fill' + cls + '" style="width:' + pct + '%"></div></div></div>';
    }).join('');
  }

  /* ── DB 아카이브 ── */
  var ROOM_NAME = { lobby: '대회의실', command: '지휘실', lounge: '라운지' };

  function highlight(text, tokens) {
    var out = esc(text);
    if (!tokens.length) return out;
    tokens.forEach(function (t) {
      if (!t) return;
      var safe = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        out = out.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
      } catch (e) { /* 잘못된 검색어 무시 */ }
    });
    return out;
  }

  function roomLabel(id) { return (state.rooms[id] && state.rooms[id].name) || ROOM_NAME[id] || id || ''; }

  function renderArchive() {
    var q = (state.dbQuery || '').trim();
    var tokens = q ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
    function hit(text) {
      var t = String(text || '').toLowerCase();
      for (var i = 0; i < tokens.length; i++) { if (t.indexOf(tokens[i]) < 0) return false; }
      return true;
    }

    var rows = [];
    state.archive.forEach(function (it) {
      if (tokens.length && !hit(it.title + ' ' + it.body + ' ' + (it.tags || []).join(' ') + ' ' + roomLabel(it.room) + ' ' + it.author)) return;
      rows.push({ kind: 'db', ts: it.createdAt ? it.createdAt.getTime() : 0, it: it });
    });
    if (tokens.length) {
      state.messages.forEach(function (m) {
        var a = agentOf(m.agent);
        var who = agentDisplay(m.agent) || m.author;
        if (!hit(m.text + ' ' + who)) return;
        rows.push({ kind: 'msg', ts: m.createdAt ? m.createdAt.getTime() : 0, m: m, who: who });
      });
    }
    rows.sort(function (a, b) { return b.ts - a.ts; });
    var shown = rows.slice(0, 80);

    var countEl = $('#dbCount');
    if (countEl) {
      countEl.textContent = tokens.length
        ? shown.length + '건 찾음' + (rows.length > shown.length ? ' (최근 80)' : '')
        : '저장 ' + state.archive.length + '건';
    }
    var hintEl = $('#dbHint');
    if (hintEl) {
      hintEl.textContent = tokens.length
        ? '아카이브 ' + state.archive.length + '건 · 회의실 최근 대화 ' + state.messages.length + '건에서 찾았습니다.'
        : '대화(messages)와 아카이브(archive_db)를 함께 찾습니다. 말풍선의 DB저장으로 대화를 바로 기록할 수 있어요.';
    }

    var box = $('#dbList');
    if (!box) return;
    if (!state.dbReady) {
      box.innerHTML = '<div class="db-empty">archive_db를 읽지 못했습니다.<br>Firestore 보안 규칙의 archive_db 접근을 확인해 주세요.</div>';
      return;
    }
    if (!state.archiveLoaded && !tokens.length) {
      box.innerHTML = '<div class="db-empty">DB 탭을 처음 열 때 아카이브(최근 200건)를 한 번만 불러옵니다.<br>잠시만 기다려 주세요.</div>';
      return;
    }
    if (!shown.length) {
      box.innerHTML = '<div class="db-empty">' + (tokens.length ? '‘' + esc(q) + '’와 맞는 기록이 없습니다.' : '저장된 기록이 없습니다.<br>위 폼에 기록하거나, 회의실 말풍선의 DB저장 버튼을 눌러 보세요.') + '</div>';
      return;
    }

    box.innerHTML = shown.map(function (row) {
      if (row.kind === 'msg') {
        var m = row.m;
        var saved = isSavedMsg(m.id);
        return '<div class="db-item">' +
          '<div class="db-item-top"><span class="db-badge talk">대화</span>' +
          '<span class="db-item-title">' + esc(roomLabel(m.roomId)) + ' · ' + esc(row.who) + '</span></div>' +
          '<div class="db-item-body">' + highlight(m.text, tokens) + '</div>' +
          '<div class="db-meta"><span>' + fmtShort(m.createdAt) + '</span>' +
          (saved ? '<i>·</i><span>DB 저장됨</span>' : '<i>·</i><button type="button" class="msg-save" data-save-msg="' + esc(m.id) + '">DB저장</button>') +
          '</div></div>';
      }
      var it = row.it;
      var parts = [];
      if (it.room) parts.push(esc(roomLabel(it.room)));
      parts.push(esc(it.author || '대장님'));
      var when = fmtShort(it.createdAt);
      if (when) parts.push(when);
      return '<div class="db-item">' +
        '<button class="db-del" type="button" data-del-db="' + esc(it.id) + '" aria-label="삭제">✕</button>' +
        '<div class="db-item-top"><span class="db-badge">' + (it.source === 'chat' ? '대화저장' : '기록') + '</span>' +
        '<span class="db-item-title">' + (it.title ? highlight(it.title, tokens) : '(제목 없음)') + '</span></div>' +
        (it.body ? '<div class="db-item-body">' + highlight(it.body, tokens) + '</div>' : '') +
        ((it.tags || []).length ? '<div class="db-tags">' + it.tags.map(function (t) { return '<span class="db-tag">#' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="db-meta">' + parts.join('<i>·</i>') + '</div>' +
        '</div>';
    }).join('');
  }

  function saveArchive(o) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return Promise.reject(new Error('no-db')); }
    return db.collection('archive_db').add({
      title: o.title || '',
      body: o.body || '',
      tags: o.tags || [],
      source: o.source || 'manual',
      room: o.room || '',
      author: o.author || myAuthor(),
      messageId: o.messageId || '',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function (ref) {
      bumpBudget('write', 1);
      if (o.messageId) {
        state.savedMsgIds[o.messageId] = true;
        saveSavedIds();
        renderChat();
      }
      return ref;
    });
  }

  function saveMessageToDb(id) {
    var m = null;
    state.messages.forEach(function (x) { if (x.id === id) m = x; });
    if (!m) { toast('메시지를 찾지 못했습니다.'); return; }
    var a = agentOf(m.agent);
    var who = m.agent === 'boss' ? '대장님' : (m.author || a.displayName);
    saveArchive({
      title: m.text.slice(0, 40) + (m.text.length > 40 ? '…' : ''),
      body: m.text,
      tags: [roomLabel(m.roomId)],
      source: 'chat',
      room: m.roomId,
      author: who,
      messageId: m.id
    }).then(function () { toast('DB에 저장했습니다.'); })
      .catch(function (err) { toast('저장 실패: ' + ((err && err.code) || '권한 또는 네트워크 확인')); });
  }

  function renderMemos() {
    var box = $('#memoList');
    if (!state.memos.length) {
      box.innerHTML = '<div class="empty">위 칸에 한 줄 메모를 남겨 보세요.<br>memos 컬렉션에 저장되고 모든 기기에서 보입니다.</div>';
      return;
    }
    box.innerHTML = state.memos.map(function (m) {
      var a = agentOf(m.agent);
      return '<div class="memo"><button class="memo-del" data-del-memo="' + esc(m.id) + '" aria-label="삭제">✕</button>' +
        '<div class="memo-text">' + esc(m.text) + '</div>' +
        '<div class="memo-foot"><span>' + a.emoji + ' ' + esc(a.displayName) + '</span><span>·</span><span>' + fmtShort(m.createdAt) + '</span></div></div>';
    }).join('');
  }

  /* ── 화면 전환 ── */
  function showView(view) {
    state.view = view;
    $$('.view').forEach(function (s) { s.hidden = s.id !== 'view-' + view; });
    $$('.menu-item').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-view') === view); });
    var bottomMap = { meeting: 'meeting', agents: 'agents', memos: 'memos' };
    $$('.tab').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-bottom') === bottomMap[view]); });
    if (view === 'db') { ensureArchive(); renderArchive(); }
    if (view === 'agents' || view === 'map') { renderAgents(); renderFloor(); }
    if (view === 'limits') renderBudget();
    if (view === 'checkins') renderCheckins();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setRoom(room) {
    state.room = room;
    try { localStorage.setItem(ROOM_KEY, room); } catch (e) { /* 무시 */ }
    state.ackOpen = null;
    if (state.inboxOn) state.inboxOn = false;   // 방을 직접 고르면 그 방 전체를 보여 준다
    if (state.replyTo && state.replyTo.roomId !== room) { state.replyTo = null; renderReplyBar(); }
    markRoomSeen(room);
    computeUnread();
    saveMsgCache();
    $$('.subtab').forEach(function (b) {
      var on = b.getAttribute('data-room') === room;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderRoomMeta(); renderRoomPeople(); renderPulse(); renderChat(); renderSubtabs();
    renderCallRow();
    scrollActiveSubtab();
  }

  /* ── 쓰기 ── */
  function sendMessage(raw) {
    var text = (raw || '').trim();
    if (!text) return false;
    if (text.length > MSG_MAX) { toast('한 줄은 ' + MSG_MAX + '자까지 보낼 수 있습니다.'); return false; }
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return false; }
    var wait = SEND_COOLDOWN - (Date.now() - state.lastSendAt);
    if (wait > 0) { toast('잠시 후 다시 보내세요 (' + Math.ceil(wait / 1000) + '초)'); return false; }
    var risky = scanSensitive(text);
    if (risky.length) {
      confirmDialog('개인정보가 들어 있을 수 있습니다',
        '<p class="warn-lead">보내려는 글에서 <b>' + esc(risky.join(' · ')) + '</b> 같은 개인정보가 보입니다.</p>' +
        '<p class="warn-note">오피스는 링크를 아는 사람이 볼 수 있습니다. 꼭 필요한 경우가 아니면 빼고 보내는 편이 안전합니다.</p>',
        '그대로 보내기', function () { deliver(text); }, function () {
          var i = $('#msgInput');
          if (i && !i.value) i.value = text;   // 취소하면 글이 사라지지 않게
        });
      return true;
    }
    deliver(text);
    return true;
  }

  function deliver(text) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    if (!isMasterSession()) {
      toast('브라우저 글쓰기는 대장님 전용입니다. AI는 watch.py --say와 초대 키를 사용하세요.');
      openLoginModal();
      return;
    }
    var payload = buildPayload(text);
    var echoId = addEcho(payload);
    state.replyTo = null;
    state.mentionPick = [];
    renderReplyBar();
    renderMentionPicks();
    syncCallChips();
    postMessage(payload, echoId);
    /* 실시간 수신이 늦거나 끊겨도 말풍선을 지우지 않는다.
       먼저 since 이후를 한 번 확인하고, 그래도 안 오면 '전송 확인 필요'로 남긴다. */
    setTimeout(function () {
      var e = findMsg(echoId);
      if (!e || !e.pending) return;
      checkNew(true);
      setTimeout(function () {
        var e2 = findMsg(echoId);
        if (!e2 || !e2.pending || e2.failed) return;
        markEcho(echoId, { confirm: true });
      }, 8000);
    }, 12000);
  }

  /* 보낼 문서 — 답글이면 원문 내용을 조금 함께 담아 두어, 나중에 원문이 화면 창 밖으로
     밀려나도 인용이 '(불러오지 못한 글)'로 바뀌지 않게 한다. */
  function buildPayload(text) {
    var payload = {
      roomId: state.room,
      agent: myId(),
      author: myAuthor(),
      text: text,
      type: 'text',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    var reply = state.replyTo;
    if (reply && reply.id) {
      payload.replyTo = reply.id;
      payload.replyText = String(reply.text || '').slice(0, 140);
      payload.replyWho = reply.who || '';
    }
    if (state.sendTo) payload.to = state.sendTo;   // 지시 받을 에이전트(없으면 전체 글)
    if (state.mentionPick.length) payload.mentions = state.mentionPick.slice();  // @팝업에서 고른 대상(여러 명)
    return payload;
  }

  function postMessage(payload, echoId) {
    state.lastSendAt = Date.now();
    db.collection('messages').add(payload).then(function () {
      bumpBudget('write', 1);
      markRoomSeen(payload.roomId);
      db.collection('rooms').doc(payload.roomId).set({
        lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(function () {});
      if (String(payload.text).indexOf('@all') >= 0) toast('전원에게 전달했습니다.');
      else if (payload.to) toast(agentDisplay(payload.to) + ' 앞으로 보냈습니다.');
    }).catch(function (err) {
      console.error(err);
      // 말풍선을 지우면 '보낸 글이 삭제됐다'로 보인다 — 실패 표시를 달아 남기고 다시 보낼 수 있게 한다
      markEcho(echoId, { failed: true, confirm: false });
      if (isQuotaError(err)) { toast('오늘 쓰기 한도에 닿았습니다. 내일 다시 보낼 수 있습니다.'); return; }
      toast('전송 실패 — 말풍선의 ‘다시 보내기’를 눌러 주세요.');
    });
  }

  /* 전송 실패·확인 필요 말풍선을 같은 내용으로 다시 보낸다 */
  function retrySend(echoId) {
    var e = findMsg(echoId);
    if (!e || !db) return;
    var out = e.out || { roomId: e.roomId, text: e.text, agent: e.agent, author: e.author };
    var payload = {
      roomId: out.roomId,
      agent: out.agent || e.agent || myId(),       // 실패한 말풍선을 쓸 때의 작성자를 그대로 유지
      author: out.author || agentDisplay(out.agent || e.agent || myId()),
      text: out.text,
      type: 'text',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (out.replyTo) { payload.replyTo = out.replyTo; if (out.replyText) payload.replyText = out.replyText; if (out.replyWho) payload.replyWho = out.replyWho; }
    if (out.to) payload.to = out.to;
    if (out.mentions && out.mentions.length) payload.mentions = out.mentions;
    markEcho(echoId, { failed: false, confirm: false, pending: true });
    postMessage(payload, echoId);
  }

  /* ── 메시지 상태(ACK) 쓰기 — 누가 바꿔도 acks 컬렉션 하나에 모인다 ── */
  function setAck(msgId, status) {
    if (!db) { toast('AI 서버에 연결되지 않았습니다.'); return; }
    if (!isMasterSession()) { toast('상태 변경은 대장님 로그인 후에 할 수 있어요.'); openLoginModal(); return; }
    if (!msgId) return;
    var ref = db.collection('acks').doc(msgId);
    state.ackOpen = null;
    if (!status) {
      ref.delete().then(function () { toast('상태 표시를 지웠습니다.'); })
        .catch(function () { toast('상태 변경 실패'); });
      renderChat();
      return;
    }
    var patch = {
      messageId: msgId,
      status: status,
      by: myId(),
      at: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    ref.set(patch, { merge: true }).then(function () {
      bumpBudget('write', 1);
      var st = null;
      ACK_STATUS.forEach(function (x) { if (x.id === status) st = x; });
      toast('상태: ' + (st ? st.label : status));
    }).catch(function (err) {
      if (isQuotaError(err)) { toast('오늘 쓰기 한도에 닿았습니다.'); return; }
      toast('상태 변경 실패: ' + ((err && err.code) || '권한 확인'));
    });
    renderChat();
  }

  /* ── 답글 대상 표시줄 ── */
  function renderReplyBar() {
    var bar = $('#replyBar');
    if (!bar) return;
    var r = state.replyTo;
    if (!r) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    var who = r.who || '이전 글';
    bar.innerHTML = '<span class="rb-ico">↩</span><span class="rb-quote"><b>' + esc(who) + '</b> ' + esc(String(r.text || '').slice(0, 50)) + '</span>' +
      '<button class="rb-close" id="replyCancel" type="button" aria-label="답글 취소">✕</button>';
    var input = $('#msgInput');
    if (input) input.focus();
  }

  function startReply(id) {
    var m = null;
    state.messages.forEach(function (x) { if (x.id === id) m = x; });
    if (!m) return;
    state.replyTo = {
      id: m.id,
      text: m.text,
      who: agentDisplay(m.agent),
      roomId: m.roomId
    };
    renderReplyBar();
  }

  /* ── 이벤트 연결 ── */
  function bind() {
    $$('.menu-item').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-view')); });
    });
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-bottom')); });
    });
    $$('.room-row').forEach(function (row) {
      row.addEventListener('click', function (e) {
        var b = e.target.closest('.subtab');
        if (!b) return;
        var id = b.getAttribute('data-room');
        if (id) setRoom(id);
      });
    });

    $('#composer').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#msgInput');
      if (state.mentionOpen) closeMentionPop();
      var sent = sendMessage(input.value);
      if (sent !== false) input.value = '';
      syncCallChips();
      $('#quickRow').hidden = true;
    });

    /* v21 — @멘션 자동완성 팝업과 고른 대상 칩 */
    var msgInput = $('#msgInput');
    if (msgInput) {
      msgInput.addEventListener('input', onMsgInput);
      msgInput.addEventListener('keydown', onMsgKeydown);
      msgInput.addEventListener('blur', function () { setTimeout(closeMentionPop, 180); });
    }
    var mentionPop = $('#mentionPop');
    if (mentionPop) mentionPop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mention]');
      if (!b) return;
      pickMention(b.getAttribute('data-mention'));
    });
    var mentionPicks = $('#mentionPicks');
    if (mentionPicks) mentionPicks.addEventListener('click', function (e) {
      var b = e.target.closest('[data-unmention]');
      if (!b) return;
      var id = b.getAttribute('data-unmention');
      state.mentionPick = state.mentionPick.filter(function (x) { return x !== id; });
      renderMentionPicks();
    });

    /* v21 — 상단 재직 상태 배지·웹 알림 토글 */
    var presenceBtn = $('#presenceBtn');
    if (presenceBtn) presenceBtn.addEventListener('click', openPresenceModal);
    var notifyBtn = $('#notifyBtn');
    if (notifyBtn) notifyBtn.addEventListener('click', toggleNotify);

    /* 답글 대상 표시줄의 ✕(매번 다시 그리므로 위임으로 듣는다) */
    var rb = $('#replyBar');
    if (rb) rb.addEventListener('click', function (e) {
      if (!e.target.closest('.rb-close')) return;
      state.replyTo = null;
      renderReplyBar();
    });

    /* 나를 부른 글 배지 */
    var mc = $('#mentionChip');
    if (mc) mc.addEventListener('click', jumpToLatestMention);

    /* v20 — 내 앞 지시함 · 완료 안 된 지시 · '나' 고르기 · 받는 사람 */
    var inboxBtn = $('#inboxBtn');
    if (inboxBtn) inboxBtn.addEventListener('click', function () {
      state.inboxOn = !state.inboxOn;
      renderChat(); renderPulse();
    });
    var todoBtn = $('#todoBtn');
    if (todoBtn) todoBtn.addEventListener('click', function () {
      state.todoOn = !state.todoOn;
      renderChat(); renderPulse();
    });
    /* v23 — 모두 읽음(새 글·멘션 배지 한 번에 정리) */
    var readAllBtn = $('#readAllBtn');
    if (readAllBtn) readAllBtn.addEventListener('click', markAllRead);
    var whoSel = $('#whoSel');
    if (whoSel) whoSel.addEventListener('change', function () {
      state.who = this.value;
      state.whoSig = '';
      try { localStorage.setItem(VIEWER_KEY, state.who); } catch (e) { /* 무시 */ }
      renderWhoSelect(); renderChat(); renderPulse(); renderChatFilter(); updateComposerHint(); renderCallRow();
    });
    var loginBtn = $('#loginBtn');
    if (loginBtn) loginBtn.addEventListener('click', function () {
      if (auth && auth.currentUser && !auth.currentUser.isAnonymous) {
        confirmDialog('로그아웃',
          '<p class="warn-lead">로그아웃하면 이 기기에서는 <b>보기만</b> 됩니다.</p>' +
          '<p class="warn-note">다시 글을 쓰려면 🔑 로그인 버튼을 눌러 주세요.</p>',
          '로그아웃', signOutMaster);
      } else {
        openLoginModal();
      }
    });
    var toBtn = $('#toBtn');
    if (toBtn) toBtn.addEventListener('click', function () {
      state.toOpen = !state.toOpen;
      renderToRow(); renderChatFilter();
    });
    var toRow = $('#toRow');
    if (toRow) toRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-to]');
      if (!b) return;
      setSendTo(b.getAttribute('data-to'));
    });

    /* v22 — 긴급 중지(상단 빨간 버튼·배너의 해제)와 @호출(입력창 위 멤버 칩) */
    var stopBtn = $('#stopBtn');
    if (stopBtn) stopBtn.addEventListener('click', openStopModal);
    var meetView = $('#view-meeting');
    if (meetView) meetView.addEventListener('click', function (e) {
      if (e.target.closest('[data-jump-inbox]')) { jumpToWaiting(); return; }
      if (!e.target.closest('[data-stop-release]')) return;
      openReleaseModal();
    });
    var callRow = $('#callRow');
    if (callRow) callRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-call]');
      if (!b) return;
      insertCall(b.getAttribute('data-call'));
    });

    /* v24 — 확인 현황 패널: 방 고르기 · 미확인만 · 멤버 줄 펼치기 · 글로 바로가기 */
    var ckRoom = $('#ckRoom');
    if (ckRoom) ckRoom.addEventListener('change', function () {
      state.checkins.room = ckRoom.value || 'all';
      state.checkins.limit = CK_DEFAULT;
      state.checkins.open = {};
      renderCheckins();
    });
    var ckWait = $('#ckWaitOnly');
    if (ckWait) ckWait.addEventListener('click', function () {
      state.checkins.waitOnly = !state.checkins.waitOnly;
      state.checkins.limit = CK_DEFAULT;
      renderCheckins();
    });
    var ckMoreBtn = $('#ckMore');
    if (ckMoreBtn) ckMoreBtn.addEventListener('click', function () {
      state.checkins.limit += CK_STEP;
      renderCheckins();
    });
    var ckList = $('#ckList');
    if (ckList) ckList.addEventListener('click', function (e) {
      var rb = e.target.closest('[data-ck-rows]');
      if (rb) {
        var rid = rb.getAttribute('data-ck-rows');
        state.checkins.open[rid] = state.checkins.open[rid] ? 0 : 1;
        renderCheckins();
        return;
      }
      var jb = e.target.closest('[data-ck-jump]');
      if (jb) {
        var m = findMsg(jb.getAttribute('data-ck-jump'));
        if (m) focusMessage(m); else toast('그 글을 화면 창에서 찾지 못했습니다.');
      }
    });

    var quick = ['@all 출근 보고 부탁합니다', '@all 오늘 현황 정리해서 보고', '잠시 10분 쉬어 갑시다', '@all 작업 우선순위 확인'];
    $('#quickRow').innerHTML = quick.map(function (q) {
      return '<button type="button" class="quick-chip">' + esc(q) + '</button>';
    }).join('');
    $$('#quickRow .quick-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#msgInput').value = b.textContent;
        $('#msgInput').focus();
      });
    });
    $('#plusBtn').addEventListener('click', function () { $('#quickRow').hidden = !$('#quickRow').hidden; });

    $('#serverPill').addEventListener('click', function () {
      var t = state.status === 'live' ? 'pickle-office 연결됨 · 새 글만 증분으로 수신 중 (실시간)'
        : state.status === 'down' ? 'AI 서버 연결 실패 — 보안 규칙 만료(2026-12-26)나 네트워크 확인'
        : '연결 중… 데스크톱이면 다시 돌아올 때 자동으로 이어 받습니다';
      toast(t + ' · 오늘 읽기 ' + state.budget.reads.toLocaleString() + '건');
    });

    var refreshBtn = $('#refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { checkNew(false); });

    $('#themeBtn').addEventListener('click', function () {
      document.body.classList.toggle('dim');
      var dim = document.body.classList.contains('dim');
      $('#themeBtn').textContent = dim ? '🌙' : '☀️';
      document.querySelector('meta[name="theme-color"]').setAttribute('content', dim ? '#101a15' : '#eef4ea');
    });

    /* 캘린더 */
    $('#calPrev').addEventListener('click', function () {
      state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() - 1, 1);
      renderCalendar();
    });
    $('#calNext').addEventListener('click', function () {
      state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() + 1, 1);
      renderCalendar();
    });
    $('#calGrid').addEventListener('click', function (e) {
      var b = e.target.closest('.cal-cell');
      if (!b || !b.getAttribute('data-date')) return;
      state.calSelected = b.getAttribute('data-date');
      renderCalendar();
    });
    $('#addEventBtn').addEventListener('click', function () {
      var d = state.calSelected || dateKey(new Date());
      openModal('일정 추가', [
        { name: 'date', type: 'date', label: '날짜', value: d },
        { name: 'title', type: 'text', label: '일정', placeholder: '예: 1청년부 소그룹 모임' }
      ], function (v) {
        if (!v.title.trim()) { toast('일정을 입력해 주세요.'); return false; }
        db.collection('events').add({
          date: v.date, title: v.title.trim(), agent: 'pickle',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () { toast('일정을 저장했습니다.'); })
          .catch(function () { toast('저장 실패'); });
        return true;
      });
    });
    $('#eventList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-del-event]');
      if (!b) return;
      if (!confirm('이 일정을 삭제할까요?')) return;
      db.collection('events').doc(b.getAttribute('data-del-event')).delete()
        .then(function () { toast('삭제했습니다.'); })
        .catch(function () { toast('삭제 실패'); });
    });

    /* 한도 */
    $('#addLimitBtn').addEventListener('click', function () {
      openModal('사용량 기록', [
        { name: 'agent', type: 'select', label: '에이전트', options: (state.agents.length ? state.agents : Object.keys(AGENT_META).filter(function (k) { return k !== 'boss'; }).map(function (k) { return { id: k, displayName: AGENT_META[k].name }; })).map(function (a) { return { value: a.id, label: a.displayName }; }) },
        { name: 'used', type: 'number', label: '사용량', placeholder: '0' },
        { name: 'total', type: 'number', label: '한도', placeholder: '100' }
      ], function (v) {
        var used = Number(v.used || 0), total = Number(v.total || 0);
        if (!total) { toast('한도를 입력해 주세요.'); return false; }
        db.collection('limits').doc(v.agent).set({ used: used, total: total, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
          .then(function () { toast('기록했습니다.'); })
          .catch(function () { toast('저장 실패'); });
        return true;
      });
    });

    /* 대화 → DB 저장 · 답글 · ACK 상태 */
    $('#chatList').addEventListener('click', function (e) {
      var more = e.target.closest('[data-more]');
      if (more) {
        var mid2 = more.getAttribute('data-more');
        if (state.expanded[mid2]) delete state.expanded[mid2]; else state.expanded[mid2] = 1;
        renderChat();
        var me2 = document.querySelector('#chatList .msg[data-msg="' + mid2 + '"]');
        if (me2 && me2.scrollIntoView) { try { me2.scrollIntoView({ block: 'nearest' }); } catch (err) { /* 무시 */ } }
        return;
      }
      var jr = e.target.closest('[data-jump-room]');
      if (jr) {
        setRoom(jr.getAttribute('data-jump-room'));
        showView('meeting');
        return;
      }
      var rt = e.target.closest('[data-retry]');
      if (rt) { retrySend(rt.getAttribute('data-retry')); return; }
      var lp = e.target.closest('[data-load-parent]');
      if (lp) { loadParent(lp.getAttribute('data-load-parent')); return; }
      var open = e.target.closest('[data-ack-open]');
      if (open) {
        var oid = open.getAttribute('data-ack-open');
        state.ackOpen = state.ackOpen === oid ? null : oid;
        renderChat();
        return;
      }
      var chip = e.target.closest('[data-ack]');
      if (chip) { setAck(chip.getAttribute('data-ack'), chip.getAttribute('data-status')); return; }
      var yes = e.target.closest('[data-ack-confirm]');
      if (yes) { confirmAck(yes.getAttribute('data-ack-confirm')); return; }
      var re = e.target.closest('[data-react]');
      if (re) { toggleReaction(re.getAttribute('data-react'), re.getAttribute('data-rk')); return; }
      var rep = e.target.closest('[data-reply]');
      if (rep) { startReply(rep.getAttribute('data-reply')); return; }
      var b = e.target.closest('[data-archive-msg]');
      if (!b) return;
      saveMessageToDb(b.getAttribute('data-archive-msg'));
    });

    /* DB */
    $('#dbSearchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.dbQuery = $('#dbSearch').value;
      renderArchive();
    });
    $('#dbSearch').addEventListener('input', function () {
      state.dbQuery = this.value;
      renderArchive();
    });
    $('#dbSearchClear').addEventListener('click', function () {
      $('#dbSearch').value = '';
      state.dbQuery = '';
      renderArchive();
      $('#dbSearch').focus();
    });
    $('#dbForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('#dbTitle').value.trim();
      var tagRaw = $('#dbTags').value.trim();
      var body = $('#dbBody').value.trim();
      if (!title && !body) { toast('제목이나 본문을 입력해 주세요.'); return; }
      var tagList = tagRaw ? tagRaw.split(/[,#]+/).map(function (t) { return t.trim(); }).filter(Boolean) : [];
      saveArchive({
        title: title || body.slice(0, 40),
        body: body,
        tags: tagList,
        source: 'manual',
        author: '대장님'
      }).then(function () {
        $('#dbTitle').value = '';
        $('#dbTags').value = '';
        $('#dbBody').value = '';
        toast('DB에 저장했습니다.');
      }).catch(function (err) {
        toast('저장 실패: ' + ((err && err.code) || '권한 또는 네트워크 확인'));
      });
    });
    $('#dbList').addEventListener('click', function (e) {
      var del = e.target.closest('[data-del-db]');
      if (del) {
        if (!confirm('이 기록을 삭제할까요?')) return;
        db.collection('archive_db').doc(del.getAttribute('data-del-db')).delete()
          .then(function () { toast('삭제했습니다.'); })
          .catch(function () { toast('삭제 실패'); });
        return;
      }
      var sm = e.target.closest('[data-save-msg]');
      if (sm) saveMessageToDb(sm.getAttribute('data-save-msg'));
    });

    /* 메모 */
    $('#memoForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#memoInput');
      var text = input.value.trim();
      if (!text || !db) return;
      db.collection('memos').add({ text: text, agent: myId(), createdAt: firebase.firestore.FieldValue.serverTimestamp() })
        .then(function () { input.value = ''; toast('메모를 저장했습니다.'); })
        .catch(function () { toast('저장 실패'); });
    });
    $('#memoList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-del-memo]');
      if (!b) return;
      if (!confirm('이 메모를 삭제할까요?')) return;
      db.collection('memos').doc(b.getAttribute('data-del-memo')).delete().catch(function () { toast('삭제 실패'); });
    });

    /* 모달 */
    $('#modalCancel').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });
    $('#modalOk').addEventListener('click', function () {
      if (!modalSubmit) return closeModal();
      var ok = modalSubmit();
      if (ok !== false) closeModal();
    });
  }

  function boot() {
    bind();
    setStatus('connecting');
    state.calSelected = dateKey(new Date());
    state.budget = loadBudget();
    loadSavedIds();
    loadReadStamps();
    initNotify();
    try {
      var viewer = localStorage.getItem(VIEWER_KEY);
      if (viewer) state.who = viewer;
      var myst = localStorage.getItem(PRESENCE_KEY);
      if (myst) state.myStatus = myst;
      /* v23-23: 지난번 보던 방으로 시작. 저장값이 없으면 요즘 글이 오가는 지휘실(command)로 연다
         (기본 'lobby'는 12-20 이후 조용해서, 기기 캐시 300건이 최근 글로 채워지면 빈 방처럼 보였다). */
      var savedRoom = localStorage.getItem(ROOM_KEY);
      state.room = savedRoom || 'command';
    } catch (e) { /* 무시 */ }
    renderRoomMeta(); renderRoomPeople(); renderSubtabs(); renderChat(); renderAgents(); renderFloor();
    renderDashboard(); renderCalendar(); renderLimits(); renderArchive(); renderMemos();
    renderBudget(); renderMentionChip(); renderReplyBar(); renderPulse(); renderToRow();
    renderPresence(); renderMentionPicks(); updateComposerHint(); renderCallRow(); renderStopBanner();
    renderCheckins();
    if (initFirebase()) {
      /* v23-20: 익명 로그인 토큰이 붙은 뒤에 실시간 연결을 연다. 과도기(2026-12-26 전)에는
         4초 안에 로그인이 끝나지 않아도 기존처럼 연결해 두었다가, 토큰이 오면 그대로 이어 간다. */
      var liveStarted = false;
      var startLive = function () { if (liveStarted) return; liveStarted = true; listen(); touchPresence(); };
      if (auth) {
        auth.onAuthStateChanged(function (u) { if (u) startLive(); syncAuthUi(); });
        setTimeout(startLive, 4000);
      } else { startLive(); }
    } else { toast('Firebase를 불러오지 못했습니다.'); }

    window.addEventListener('online', function () {
      if (db) setStatus('connecting');
      resumeLive();
    });
    window.addEventListener('offline', function () { setStatus('down'); });

    /* 신선도(마지막 활동) 라벨은 30초마다 스스로 새로 센다 — 추가 읽기 없음 */
    setInterval(function () {
      if (state.view === 'agents') renderAgents();
      else if (state.view === 'map') renderFloor();
      else if (state.view === 'meeting') { renderRoomPeople(); renderPulse(); }
      renderPresence();
    }, 30000);

    /* 오래 안 보면 실시간 수신을 잠시 떼어 읽기를 아끼고, 돌아오면 새 글만 이어 받는다 */

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (!pauseTimer) pauseTimer = setTimeout(pauseLive, 90000);
        return;
      }
      if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
      if (!db || !navigator.onLine) return;
      if (state.status === 'down') setStatus('connecting');
      resumeLive();
    });

    /* 확인·검증용 최소 정보(민감값 없음) */
    window.__officeDebug = {
      info: function () {
        return {
          since: msgSince ? msgSince.toISOString() : null,
          messages: state.messages.length,
          unread: state.unread,
          mentions: state.mentionCount,
          acks: state.acks,
          ackOpen: state.ackOpen,
          replyTo: state.replyTo,
          budget: state.budget,
          listenState: state.listenState,
          status: state.status,
          archiveLoaded: state.archiveLoaded,
          saved: Object.keys(state.savedMsgIds).length,
          mentionRooms: state.mentionRooms || {},
          mentionPick: state.mentionPick.slice(),
          reads: state.reads,
          reactions: state.reactions,
          late: countLate(),
          notifyOn: state.notifyOn,
          queries: debugLog.slice()
        };
      },
      readsOf: function (id) { return readersOf(id); },
      reactionsOf: function (id) { return state.reactions[id] || {}; },
      lateOf: function (id) { var m = findMsg(id); return !!m && isLate(m); },
      mentionPopup: function () { return { open: state.mentionOpen, items: state.mentionItems.map(function (x) { return x.id; }), idx: state.mentionIdx }; },
      presence: function (id) {
        var a = null;
        state.agents.forEach(function (x) { if (x.id === id) a = x; });
        return a ? presenceOf(a) : null;
      },
      filter: function () {
        return {
          who: state.who,
          inbox: state.inboxOn,
          todo: state.todoOn,
          sendTo: state.sendTo,
          shown: chatMessages().length
        };
      },
      pulse: function (roomId) { return roomPulse(roomId || state.room); },
      targets: function (id) {
        var m = null;
        state.messages.forEach(function (x) { if (x.id === id) m = x; });
        return m ? msgTargets(m) : null;
      },
      checkins: function () {
        var all = noticeList().map(function (m) { var s = noticeRows(m); return { id: m.id, room: m.roomId, unreadN: s.unreadN, ackN: s.ackN, readN: s.readN, total: s.total, rows: s.rows.map(function (r) { return r.id + ':' + (r.key || 'none'); }) }; });
        return { room: state.checkins.room, waitOnly: state.checkins.waitOnly, limit: state.checkins.limit, notices: all };
      },
      noticeOf: function (id) {
        var m = findMsg(id);
        if (!m) return null;
        var s = noticeRows(m);
        return { isNotice: isNoticeMsg(m), total: s.total, unreadN: s.unreadN, ackN: s.ackN, readN: s.readN, rows: s.rows.map(function (r) { return r.id + ':' + (r.key || 'none'); }) };
      }
    };

    /* 매니페스트 바로가기: ?room=<방 id>, ?view=memos|agents|db */
    try {
      var q = new URLSearchParams(location.search);
      var room = q.get('room');
      if (room && /^[A-Za-z0-9_-]{1,40}$/.test(room)) {
        state.pendingRoom = room;
        setRoom(room);
        showView('meeting');
      }
      var view = q.get('view');
      if (view && ['meeting', 'map', 'dashboard', 'calendar', 'limits', 'db', 'agents', 'memos', 'checkins'].indexOf(view) >= 0) showView(view);
    } catch (e) { /* 구형 브라우저 */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
