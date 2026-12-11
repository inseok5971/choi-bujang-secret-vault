# BYTE BACK 방어전 시작 틀 R5

이 저장소는 BYTE BACK 방어전 과제를 단계별로 진행하는 저장소입니다. 포함된 메모는 모두 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 현재 상태: 2단계 완료 (자료를 코드 밖으로 옮김)

- 가상 메모는 더 이상 저장소 파일(data.json, public/data.json)에 들어있지 않습니다. Supabase 프로젝트의 `notes` 테이블로 옮겼습니다.
- 화면(`public/index.html`)과 서버 API(`api/notes.js`)가 `SUPABASE_URL`, `SUPABASE_SECRET_KEY` 환경변수로 Supabase에 접속해 자료를 읽습니다. 두 값은 Vercel 프로젝트의 Environment Variables에 등록돼 있으며 저장소에는 커밋되지 않습니다.
- `/data.json`은 더 이상 생성되지 않아 404가 됩니다. 자료는 `/api/notes`에서만 제공됩니다.
- `vercel.json`에 `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy` 보안 헤더를 추가했습니다.
- 아직 `/api/notes`는 로그인 검사가 없어 누구나 호출할 수 있습니다. 이 부분은 3단계(로그인 붙이기)에서 막습니다.
- 1단계에서 공개됐던 과거 커밋과 배포 기록(Git 히스토리)은 지워지지 않았습니다. 과거 기록에는 여전히 가상 메모가 남아 있을 수 있다는 점을 알고 있습니다.

## 1단계: 학생이 했던 세 걸음 (완료)

1. GitHub 계정을 만들었습니다.
2. 방어전 1단계 카드의 **Deploy** 버튼으로 Vercel에 GitHub 저장소를 복제·배포했습니다.
3. 배포 주소(`https://…vercel.app`)를 방어전 1단계 카드에 제출해 판정을 통과했습니다 (100/100점).

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.## 10단계: 백업에서 자료실을 되살립니다

### 1. 안전 정책 사본 (검증 → 중단 조건 → 시험 사본만 복원)
- 안전 정책 = 1~9단계의 `src/decider.mjs` 규칙(device_registered, step_up_required, resource_zone), `aleph.config.json`의 `allowedRoutes`, DB 접근 정책(RLS).
- 침해 전에 만든 사본: `docs/policy-backup.json` (버전 `10단계-사전백업`, 정책 SHA-256 해시 포함).
- `node scripts/policy-restore.mjs`: 복원 전에 사본을 **다시 읽어** 해시를 검증하고, **사본 버전과 바뀔 항목(변경 범위)** 을 먼저 보여 줍니다. 사본이 없거나 해시 검증에 실패하면 **중단하고 아무것도 쓰지 않습니다.**
- `--apply`를 붙이면 검증을 통과한 경우에만 시험 정책 사본(`docs/policy-test-copy.json`)만 되돌립니다. 실제 운영 정책 파일은 읽기만 하며 바꾸지 않습니다. 다른 서비스 규칙과 감사 기록은 보존합니다.

### 2. 메모 한 건 복원 (시험 계정 B)
- 비공개 메모 사본: Supabase `notes_backup` 표(RLS 켬, 브라우저 권한 없음, 서버만 접근). 메모가 처음 만들어질 때 DB 트리거가 ID·소유자·제목·내용과 SHA-256 해시를 한 번만 저장합니다. 이후 변조·삭제해도 사본은 바뀌지 않으며, 이 표가 감사 기록 역할로 보존됩니다.
- 복원 대상(시험 계정 B의 가상 메모): ID **8**
- 복원 경로: 서비스 `notes`, `POST /api/restore` (본문 `{"id": 8}`, 로그인 필요). 복원 전에 사본을 다시 읽어 ID·소유자·내용 해시를 대조하고, 사본이 없거나(404) 소유자가 다르거나 해시 검증에 실패하면(409/403) 복원을 중단합니다. 대조가 통과해야만 그 한 건만 되돌립니다. 다른 메모, `notes_backup`(감사 기록), 정책 규칙은 건드리지 않습니다.
- 복원 뒤 확인: 복원된 메모의 ID, **소유자**, 내용 해시가 사본(`notes_backup`)의 ID·소유자·내용 해시와 각각 같은지 대조합니다. 세 값이 모두 같을 때만 복원이 맞다고 봅니다. 소유자 대조(복원된 메모의 user_id = 사본의 user_id) - 미실행. ID 대조 - 미실행. 내용 해시 대조 - 미실행.

### 3. 복구 뒤 재시험 순서 (정상 요청은 허용, 금지 요청은 거부)
모두 아직 실행하지 않았으므로 **미실행**입니다. 결과를 꾸며 적지 않습니다.
1. 정상 요청 허용: A 계정이 자기 메모를 읽고 쓰는 요청(`GET /api/notes`, `POST /api/notes`)이 허용되는지 - 미실행
2. device_registered: 미등록 기기 요청이 거부되는지 - 미실행
3. step_up_required: 복합 이상 접속이 step_up으로 이어지는지 - 미실행
4. resource_zone: 메모 전체 목록·공지 쓰기가 거부되는지 - 미실행
5. allowedRoutes: 허용 경로 밖 요청이 거부되는지 - 미실행
6. RLS: B가 A의 메모를 읽거나 고치려 할 때 거부되는지 - 미실행
7. `npm run decider:test`, `npm run detect:test` - 미실행

## 11단계: 나만의 접속 앱을 완성합니다

- 설치형 웹앱: `public/manifest.webmanifest`(앱 이름·오프라인 안내 문구 포함)을 `public/index.html`에 연결했습니다. 따로 설치하는 접속 프로그램은 만들지 않았습니다. 앱을 설치했다는 표시만으로는 기기를 확인한 것으로 보지 않습니다.
- 기기 승인 흐름: 화면의 "기기 승인 요청" 버튼은 `POST /api/device`로 'pending' 요청만 남깁니다. 승인(approved)은 서버의 `device_approvals` 표에서 운영자만 바꿀 수 있고, 브라우저 버튼이나 브라우저 저장소 값으로는 권한이 생기지 않습니다.
- 승인 전에는 보호 자료(메모)를 표시하지 않습니다. 화면은 `GET /api/device`가 서버에서 'approved'를 돌려준 뒤에만 기존 자료실을 엽니다.
- 기기 키나 토큰을 브라우저 저장소에 새로 넣지 않았습니다(기존 로그인 세션은 sessionStorage 그대로).
- 기존 보호 요청의 정상·거부 결과(`/api/notes`, 판정기 규칙)는 바꾸지 않았습니다.
- 직접 확인: 승인 전 자료 비표시, 승인 기기에서 기존 화면 열림, `npm run bundle` - 미실행.

## 12단계: 탈환 작전실을 완성합니다

### 화면과 실측 기록
- 탈환 작전실: `/ops.html`. 로그인하면 `GET /api/ops`가 서버에서 읽은 값(판정기 규칙 목록, 탐지 규칙, 회수 상태, 복구 사본 수, 기기 승인 상태)을 보여 줍니다. 메모 본문은 표시하지 않습니다. 화면의 성공 문구를 통과 근거로 쓰지 않습니다.
- 회수 상태는 `unverified`로 표시합니다. 탐지는 회수 제안(propose_revocation)까지만 로컬 규칙으로 구현했고, 실제 접속 회수는 제공 엔진이 집행합니다.
- 정상·금지 요청 표: `public/test-results.json`(화면 하단에 표시). 실제 배포 주소에 보낸 11건의 요청 ID, 기대 결과, 실제 HTTP 결과, 확인 시각을 담았고 11건 모두 기대와 같았습니다(금지 요청 거부, 정상 요청 허용).
- 41종 대표 공격 전체 시험, `npm run decider:test`, `npm run detect:test`는 **미실행**이며 통과 처리하지 않았습니다.

### 구성과 출처
- 학생이 만든 부분: `src/decider.mjs`(판정 규칙 device_registered / step_up_required / resource_zone), `src/detect.mjs`(10분 120건 초과 GET 폭주 탐지), `api/*`(로그인 중계, 메모, 복원, 기기 승인, 작전실 요약), `public/`(접속 앱 화면, manifest, 작전실), `xdr/*`(보너스 XDR 판단 모듈).
- 제공 엔진: ALEPH SDP 엔진(반 엔진·심판 서버)을 사용합니다. 학생 코드가 아니며 이 저장소에 포함하지 않습니다. 비밀값은 저장소에 포함하지 않고 Vercel 환경변수로만 둡니다.

### 설치·실행·중지·복구
1. 설치: `npm install` (Node 22 이상)
2. 실행: Vercel에 배포하고 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 설정합니다. 로컬 연습은 `npm run decider:test`, `npm run detect:test`.
3. 중지: Vercel 프로젝트에서 배포를 내리거나 환경변수를 지우면 `/api/*`가 거부됩니다.
4. 복구: 10단계 절차대로 `POST /api/restore`와 `node scripts/policy-restore.mjs`를 씁니다.
