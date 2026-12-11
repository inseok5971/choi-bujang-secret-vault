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

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 10단계: 백업에서 자료실을 되살립니다

- 안전 정책: 1~9단계의 `src/decider.mjs` 규칙(device_registered, step_up_required, resource_zone), `aleph.config.json`의 `allowedRoutes`, DB 접근 정책(RLS)입니다. 실제 운영 정책은 이번 단계에서 바꾸지 않았습니다.
- 비공개 메모 사본: Supabase `notes_backup` 표(RLS 켬, 브라우저 권한 없음, 서버만 접근). 메모가 처음 만들어질 때 DB 트리거가 ID·소유자·제목·내용과 SHA-256 해시를 한 번만 저장합니다. 이후 변조·삭제해도 사본은 바뀌지 않습니다.
- 복원 대상(시험 계정 B의 가상 메모): ID **8**
- 복원 경로: 서비스 `notes`, `POST /api/restore` (본문 `{"id": 8}`, 로그인 필요). 사본의 ID·소유자·내용 해시를 대조해 그 한 건만 되돌리고, 다른 메모와 `notes_backup`은 건드리지 않습니다.
- 복구 뒤 재시험 순서(실제 실행 결과는 아래 표에 직접 기록하며, 미실행은 미실행으로 둡니다):
  1. 본인 정상 요청: `GET /api/notes`로 복원된 메모가 보이는지 확인 - 미실행
  2. 다른 계정 메모 요청(수정·삭제)이 거부되는지 확인 - 미실행
  3. 로그인 없이 `/api/notes`, `/api/restore` 호출이 401인지 확인 - 미실행
  4. `npm run decider:test`, `npm run detect:test` - 미실행
- 직접 실행한 시험: 메모 ID 8를 변조 뒤 `/api/restore`로 복원(200), 삭제 뒤 복원(200)을 확인했습니다. 심판 판정은 아닙니다.
