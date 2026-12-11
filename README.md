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

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.- 복원 전 검증(중단 조건): 복원 전에 사본(`notes_backup`)을 다시 읽어 ID·소유자·내용 해시를 대조하고, 사본 버전(백업 시각)과 바뀔 항목(제목·내용)을 응답과 로그로 먼저 확인합니다. 사본이 없거나(404) 소유자가 다르거나 해시 검증에 실패하면(409) 복원을 중단하고 아무것도 쓰지 않습니다. 안전 정책(decider 규칙, allowedRoutes, RLS)도 복원 전에 검증한 사본과 다시 대조하며, 사본이 없거나 검증에 실패하면 복원하지 않습니다. 실제 운영 정책은 건드리지 않습니다.
- 복구 뒤 재시험 순서(아직 아무것도 실행하지 않았으므로 모두 미실행입니다):
  1. device_registered: 미등록 기기 요청이 거부되는지 확인 - 미실행
  2. step_up_required: 복합 이상 접속이 step_up으로 이어지는지 확인 - 미실행
  3. resource_zone: 메모 전체 목록과 공지 쓰기가 거부되는지 확인 - 미실행
  4. allowedRoutes: aleph.config.json의 허용 경로 밖 요청이 거부되는지 확인 - 미실행
  5. RLS: 다른 계정으로 내 메모를 읽거나 고치려 할 때 거부되는지 확인 - 미실행
