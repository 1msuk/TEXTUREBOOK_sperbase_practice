<div align="center">

<img src="public/favicon.svg" width="88" alt="Texturebook 마스코트" />

# Texturebook Lite

**책 속 한 문장을 나누는 텍스트 중심 북 커뮤니티**

React + Supabase(PostgreSQL)로 다시 만든 Texturebook 간소화 버전

[![Live Demo](https://img.shields.io/badge/Live_Demo-texturebook--lite.onrender.com-243063?style=for-the-badge)](https://texturebook-lite.onrender.com)

![React](https://img.shields.io/badge/React_18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_3-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Render](https://img.shields.io/badge/Render-000000?logo=render&logoColor=white)

<img src="docs/images/home-desktop.png" width="820" alt="메인 화면" />

</div>

> 데모 서버는 Render 무료 플랜이라 15분 동안 접속이 없으면 잠듭니다. 처음 열 때 30~60초 정도 걸릴 수 있어요.

---

## 목차

1. [프로젝트 소개](#1-프로젝트-소개)
2. [화면](#2-화면)
3. [주요 기능](#3-주요-기능)
4. [기술 스택](#4-기술-스택)
5. [아키텍처](#5-아키텍처)
6. [로컬 실행 방법](#6-로컬-실행-방법)
7. [배포](#7-배포-render)
8. [보안과 개인정보](#8-보안과-개인정보)
9. [Troubleshooting](#9-troubleshooting)
10. [Next Steps](#10-next-steps)
11. [배운 점](#11-배운-점)

---

## 1. 프로젝트 소개

기존 Firebase(Firestore) 기반 Texturebook을 **관계형 DB + Row Level Security** 구조로 다시 구현한 Supabase 학습 프로젝트입니다.

같은 서비스를 NoSQL과 RDB 양쪽으로 설계해 보면서 **데이터 모델링, 권한 설계(GRANT + RLS), 인증 흐름**의 차이를 직접 겪고 정리하는 것이 목표였습니다. 개발부터 배포, 실제 이메일 인증 흐름의 E2E 검증까지 진행했습니다.

## 2. 화면

> 아래 스크린샷은 모두 가짜 데이터로 촬영했습니다. 실제 사용자 정보는 포함되어 있지 않습니다.

| 로그인 후 피드 | 모바일 |
|:---:|:---:|
| <img src="docs/images/feed-logged-in.png" width="520" alt="로그인 후 피드와 작성 화면" /> | <img src="docs/images/feed-mobile.png" width="240" alt="모바일 화면" /> |

| 이메일 미인증 시 재발송 안내 |
|:---:|
| <img src="docs/images/auth-resend.png" width="320" alt="인증 메일 재발송 버튼" /> |

## 3. 주요 기능

| 기능 | 설명 |
|---|---|
| 회원가입 / 로그인 | Supabase Auth 이메일 인증. 가입하면 DB 트리거가 프로필을 자동 생성 |
| 인증 메일 재발송 | 미인증 로그인, 중복 가입, 만료된 링크일 때 재발송 버튼 노출 (60초 쿨다운) |
| 구절 작성 / 삭제 | 책 제목 + 인상 깊은 구절 + 한 줄 감상. 본인 글만 삭제 가능 |
| 좋아요 | 1인 1회(복합 PK). 낙관적 업데이트 후 실패하면 롤백 |
| 피드 | 최신순, `PAGE_SIZE + 1`개 조회로 COUNT 쿼리 없이 '더 보기' 판단 |
| 비로그인 열람 | 로그인 없이 피드 조회 가능 (쓰기는 GRANT와 RLS로 차단) |

## 4. 기술 스택

| 영역 | 기술 | 선택 이유 |
|---|---|---|
| Frontend | React 18, Vite 8, Tailwind CSS 3 | 빠른 개발 서버, 유틸리티 클래스 기반 디자인 시스템(남색 팔레트, 라운드 UI) |
| Backend | Supabase (PostgreSQL, Auth, RLS) | SQL 기반 모델링과 행 단위 권한을 직접 설계하기 위해 |
| Mail | Brevo (커스텀 SMTP) | Supabase 기본 메일 서버의 발송 제한 해소 |
| Deploy | Render | GitHub 연동 자동 배포 |

## 5. 아키텍처

### 데이터 모델

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "가입 시 트리거로 생성"
    PROFILES ||--o{ POSTS : writes
    PROFILES ||--o{ LIKES : gives
    POSTS ||--o{ LIKES : receives

    PROFILES {
        uuid id PK "auth.users.id 참조"
        text nickname "2~20자"
        timestamptz created_at
    }
    POSTS {
        bigint id PK
        uuid user_id FK
        text book_title "1~100자"
        text quote "1~1000자"
        text comment "0~500자, 선택"
        timestamptz created_at
    }
    LIKES {
        uuid user_id PK,FK
        bigint post_id PK,FK
        timestamptz created_at
    }
```

- 이메일과 비밀번호는 Supabase Auth(`auth.users`)에만 있고, 서비스 테이블에는 `id` 참조만 둡니다.
- `feed_posts` View에서 닉네임 JOIN과 좋아요 수 집계를 처리하고, `security_invoker = true`로 조회하는 사용자 권한(RLS)이 그대로 적용되게 했습니다.
- 인덱스: `posts(created_at desc)`, `posts(user_id)`, `likes(post_id)`

### 권한 설계 (GRANT + RLS 두 겹)

| 테이블 | 비로그인 (anon) | 로그인 (authenticated) | RLS 조건 |
|---|---|---|---|
| `profiles` | 조회 | 조회, 본인 수정 | `auth.uid() = id` |
| `posts` | 조회 | 조회, 본인 명의 작성·수정·삭제 | `auth.uid() = user_id` |
| `likes` | 조회 | 조회, 본인 좋아요 추가·취소 | `auth.uid() = user_id` |

### 회원가입과 인증 흐름

```mermaid
sequenceDiagram
    participant U as 사용자
    participant A as 앱 (React)
    participant S as Supabase Auth
    participant DB as PostgreSQL
    participant M as Brevo SMTP

    U->>A: 이메일, 비밀번호, 닉네임 입력
    A->>S: signUp (emailRedirectTo = 현재 주소)
    S->>DB: auth.users INSERT
    DB->>DB: handle_new_user 트리거로 profiles 생성
    S->>M: 인증 메일 발송
    M-->>U: 인증 링크
    U->>A: 링크 클릭 (Redirect URLs 허용 목록 확인)
    A->>S: URL의 토큰으로 세션 생성
```

### 폴더 구조

```
src/
├── lib/supabase.js          # 클라이언트 싱글톤 (env 누락 시 안내 화면)
├── services/                # 데이터 접근 계층 (UI와 분리)
│   ├── authService.js       # 가입, 로그인, 인증 메일 재발송
│   ├── postService.js       # 피드, 작성, 삭제, 좋아요
│   └── errors.js            # Postgres/Auth 에러 → 한국어 메시지
├── hooks/
│   ├── useAuth.jsx          # 세션 + 프로필 Context
│   └── useFeed.js           # 피드 상태, 낙관적 좋아요
└── components/              # 화면 컴포넌트
supabase/migrations/
├── 0001_init.sql             # 테이블, 인덱스, 트리거, RLS, View
├── 0002_privacy_nickname.sql # 기본 닉네임에서 이메일 정보 제거
├── 0003_api_grants.sql       # 역할별 GRANT
└── 0004_features.sql         # 관리자, 게시물 5개 제한, 감정 표현, 댓글, 사진(Storage), 보안 보강
```

## 6. 로컬 실행 방법

### 준비물

| 항목 | 버전 |
|---|---|
| Node.js | 20.19 이상 또는 22.12 이상 |
| Git | 최신 |
| Supabase 프로젝트 | 무료 플랜 가능 |

### Supabase 설정

1. 프로젝트를 만들 때 **Grant API access to new tables** 옵션을 켭니다.
2. **SQL Editor**에서 `supabase/migrations`의 SQL을 `0001 → 0002 → 0003 → 0004` 순서로 실행합니다.
3. **Authentication → URL Configuration**에서 Site URL과 Redirect URLs를 설정합니다. (로컬: `http://localhost:5173/**`)
4. **Project Settings → API**에서 Project URL과 anon(public) 키를 복사합니다.

### 실행

```bash
git clone https://github.com/1msuk/TEXTUREBOOK_sperbase_practice.git
cd TEXTUREBOOK_sperbase_practice
npm install
```

프로젝트 루트(`package.json`과 같은 위치)에 `.env.local` 파일을 만듭니다. Windows에서는 메모장 대신 **VS Code에서 새 파일로 만드는 것**을 권장합니다. 메모장은 `.env.local.txt`로 저장되는 경우가 있습니다.

```bash
# .env.local  (.gitignore 대상, 절대 커밋하지 않음)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

```bash
npm run dev    # http://localhost:5173
```

> Vite는 환경 변수를 **서버가 시작될 때만** 읽습니다. `.env.local`을 고친 뒤에는 `Ctrl+C`로 서버를 끄고 다시 실행하세요.

## 7. 배포 (Render)

| 단계 | 설정 |
|---|---|
| Build Command | `npm install && npm run build` |
| 환경 변수 | Render Dashboard → Environment에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 등록 |
| Supabase Site URL | 배포 주소로 변경 |
| Supabase Redirect URLs | `https://<배포 주소>/**`와 `http://localhost:5173/**` 둘 다 등록 |
| 메일 | Authentication → SMTP Settings에서 커스텀 SMTP(Brevo) 연결 |

## 8. 보안과 개인정보

강의 자료 "데이터베이스 테이블 설계와 개인정보 보호" 체크리스트를 기준으로 점검했습니다.

| 항목 | 적용 내용 |
|---|---|
| 키 관리 | 프론트엔드에는 anon 키만 사용. `service_role` 키는 사용하지 않음. 실제 값은 `.env.local`에만 두고 `.env.example`에는 예시 값만 둠 |
| 인증 정보 분리 | 이메일·비밀번호는 Supabase Auth에만 저장. 서비스 테이블에는 `auth.users.id` 참조만 둠 |
| 최소 노출 | 공개 테이블(`profiles`)에 이메일 정보를 복제하지 않음. 기본 닉네임은 무작위 생성 |
| 권한 | GRANT로 역할별 작업을 제한하고, RLS로 행 단위 소유권을 검증 |
| 이메일 열거 방지 | 인증 메일 재발송 결과 문구를 계정 존재 여부와 관계없이 동일하게 표시 |
| 로그 | 배포 환경에서는 에러 원문 대신 에러 코드만 콘솔에 기록 |
| 의존성 | `npm audit` 0건 (Vite 5 → 8 업그레이드로 dev 서버 취약점 GHSA-67mh-4wv8-2f99 해소) |

### 커밋 전 점검 기록

| 점검 항목 | 결과 |
|---|---|
| `.env*` 파일 Git 추적 여부 (`.env.example` 제외) | 없음 |
| 커밋 이력 전체 키 패턴 검색 (JWT, Supabase 키, DB 연결 문자열, 각종 API 토큰) | 없음 |
| 코드 내 URL·키 하드코딩 | 없음 |
| `dangerouslySetInnerHTML`, `eval` 사용 | 없음 |

## 9. Troubleshooting

개발부터 배포까지 실제로 겪은 문제를 **증상 / 원인 / 해결** 순서로 정리했습니다. 제목을 누르면 펼쳐집니다.

### 로컬 환경 (Windows)

<details>
<summary><b>1. VS Code 터미널에서 <code>npm</code>을 인식하지 못함</b></summary>

- **증상**: `npm: 'npm' 용어가 cmdlet ... 으로 인식되지 않습니다`
- **원인**: Node.js는 설치되어 시스템 PATH에도 등록돼 있었지만, VS Code 터미널이 Node 설치 전에 열려 예전 PATH를 쓰고 있었습니다.
- **해결**: VS Code를 완전히 종료하고 다시 실행했습니다. 현재 터미널에서 바로 반영하려면 아래 명령을 씁니다.
  ```powershell
  $env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")
  ```
- **교훈**: 프로그램을 설치한 뒤에는 터미널(에디터)을 다시 시작해야 PATH가 반영됩니다.
</details>

<details>
<summary><b>2. 실제 키를 <code>.env.example</code>에 입력함 (보안 사고 직전)</b></summary>

- **증상**: Git에 올라가는 `.env.example`에 실제 Supabase 키를 입력했습니다.
- **확인**: `git status`, `git diff`, `git log`로 확인한 결과 커밋·푸시 기록이 없어 유출은 없었고, 키 재발급도 필요 없었습니다.
- **해결**: 파일을 원래대로 되돌렸습니다.
- **교훈**: 실제 키는 `.gitignore`에 포함된 `.env.local`에만 넣습니다. push 전에는 `git status`에 `.env` 파일이 없는지 확인합니다.
</details>

<details>
<summary><b>3. "Supabase 연결이 필요해요" 안내 화면만 계속 뜸</b></summary>

- **증상**: `.env.local`을 만들었는데도 앱이 환경 변수를 읽지 못했습니다.
- **원인**: 여러 실수가 겹쳐 있었습니다.
  - cmd에 `VITE_SUPABASE_URL=...`을 명령어로 입력 → `내부 또는 외부 명령이 아닙니다`
  - `echo ... > .env.local`로 만들면서 키 줄이 빠져 파일에 URL 한 줄만 저장됨
  - 예시 줄이 `#`으로 주석 처리된 채 남아 있었고, 실제 키 줄 앞에 `echo `가 붙어 있었음
- **해결**: 주석 줄과 `echo ` 접두어를 지우고 `KEY=값` 형식만 남긴 뒤 개발 서버를 다시 시작했습니다. `dir /a .env*`, `type .env.local`로 파일 크기와 내용을 확인했습니다.
- **교훈**: 환경 변수는 파일에, 명령은 터미널에. 터미널 명령을 파일 안에 붙여 넣지 않습니다.
</details>

<details>
<summary><b>4. 여전히 연결 실패 (<code>ENOTFOUND</code>)</b></summary>

- **증상**: Node 스크립트로 Supabase REST API를 호출하자 `ENOTFOUND`(주소를 찾지 못함)가 났습니다.
- **원인**: `VITE_SUPABASE_URL`이 예시 값(`your-project-ref`) 그대로였고, 키 값 뒤에 ` .env.local` 문자열이 붙어 있었습니다 (`echo` 명령 잔여물).
- **해결**: 키 뒤의 불필요한 문자열을 지우고, anon 키(JWT) payload에 들어 있는 프로젝트 ref로 URL을 다시 구성했습니다. 키의 role이 `anon`인지(`service_role`이 아닌지)도 확인했습니다. 이후 `profiles`, `posts`, `likes`, `feed_posts` 모두 HTTP 200을 확인했습니다.
- **교훈**: JWT는 점(`.`)으로 나뉜 세 부분이어야 합니다. 값에 공백이나 따옴표가 섞이면 실패합니다.
</details>

<details>
<summary><b>5. 프로젝트가 <code>C:\Windows\System32</code> 안에 clone됨</b></summary>

- **증상**: clone한 폴더를 찾을 수 없었습니다.
- **원인**: 관리자 권한 cmd는 시작 위치가 `System32`라서 그 안에 clone됐습니다.
- **해결**: `move`는 파일 잠금 때문에 실패해서, `C:\dev`에 새로 clone하고 `.env.local`을 다시 만들었습니다.
</details>

### Supabase 설정

<details>
<summary><b>6. 테이블은 있는데 API에서 permission denied 위험</b></summary>

- **원인**: 프로젝트 생성 시 "Grant API access to new tables"가 꺼져 있었습니다. RLS 정책은 테이블에 대한 GRANT가 있어야 비로소 적용됩니다.
- **해결**: 옵션을 켜고, `0003_api_grants.sql`에 역할별 GRANT를 명시했습니다. (`anon`: 조회만, `authenticated`: 필요한 쓰기만)
- **검증**: anon 키로 REST를 직접 호출해 `GET /feed_posts` 200, 비로그인 `POST /posts`는 401과 `42501`(RLS 차단)을 확인했습니다.
</details>

<details>
<summary><b>7. 기본 메일 서버로는 실사용자에게 인증 메일이 가지 않음</b></summary>

- **원인**: Supabase 기본 메일 서버는 조직 팀원 주소로만 발송하고, 시간당 발송 수도 매우 적습니다.
- **해결**: Brevo 커스텀 SMTP를 연결했습니다.
- **헷갈렸던 점**: SMTP Username은 가입 이메일이 아니라 Brevo가 따로 발급하는 SMTP Login이고, 비밀번호 칸에는 API key가 아니라 **SMTP key**를 넣어야 합니다.
- **검증**: 발송 한도가 늘어난 것과 메일이 실제로 도착하는 것을 확인했습니다.
</details>

<details>
<summary><b>8. 기본 닉네임이 이메일 아이디를 공개함 (개인정보)</b></summary>

- **원인**: 가입 트리거가 닉네임이 없으면 이메일 `@` 앞부분을 썼습니다. `profiles`는 비로그인도 조회할 수 있어서 이메일 일부가 공개된 셈이었습니다.
- **발견**: 테스트 계정의 닉네임이 이메일 아이디와 같은 것을 SQL로 확인했습니다.
- **해결**: 무작위 닉네임을 쓰도록 트리거를 교체하고, 기존 데이터도 함께 바꿨습니다 (`0002_privacy_nickname.sql`).
- **근거**: 개인정보 최소 수집·최소 노출 원칙
</details>

### 배포 후 인증

<details>
<summary><b>9. 배포 후 인증 메일 링크가 localhost로 감</b></summary>

- **원인**: Site URL이 `http://localhost:5173`이었고 배포 주소가 Redirect URLs 허용 목록에 없었습니다. Supabase는 `emailRedirectTo`가 허용 목록에 없으면 **오류 없이 Site URL로 바꿔 버립니다.**
- **오진**: 처음에는 기본 SMTP 제한 때문이라고 추정했지만, `auth.users.confirmation_sent_at`을 확인해 보니 메일은 이미 정상 발송된 상태였습니다.
- **해결**: Site URL을 배포 주소로 바꾸고, Redirect URLs에 배포 주소와 localhost를 모두 등록했습니다.
</details>

<details>
<summary><b>10. "인증 메일을 보냈어요"라고 나오는데 메일이 오지 않음 (코드 버그)</b></summary>

- **원인**: 이미 가입된 이메일로 다시 가입하면 Supabase는 이메일 열거 공격을 막기 위해 **성공처럼 응답하고 메일은 보내지 않습니다** (`identities: []`). 코드는 세션이 없다는 것만 보고 "메일 보냈어요"를 표시했습니다.
- **발견**: Auth 로그의 `action: user_repeated_signup`과, `auth.users` 행 수가 늘지 않은 것을 확인했습니다.
- **해결**:
  - `signUp`: `identities`가 빈 배열이면 "이미 가입된 이메일" 오류로 처리
  - `resendConfirmation()` 추가 (`supabase.auth.resend`, 60초 쿨다운)
  - 로그인 시 `email_not_confirmed`를 구분해 재발송 버튼 표시
  - 만료되거나 이미 쓴 링크(`#error_code=otp_expired`)로 돌아오면 안내 문구 표시
  - 재발송 결과 문구는 계정 존재 여부와 관계없이 동일하게 유지 (열거 방지)
</details>

<details>
<summary><b>11. 그래도 "이미 가입됨"이 뜨고 로그인도 안 됨</b></summary>

- **원인**: 테스트용으로 만든 **초대(invite) 계정은 비밀번호가 없습니다.** 가입하면 "이미 가입", 로그인하면 실패, 이미 인증된 상태라 재발송도 되지 않았습니다. 다른 테스트 계정은 localhost 링크가 담긴 예전 메일만 받은 상태였습니다.
- **해결**: 테스트 계정을 모두 삭제했습니다 (`on delete cascade`로 `profiles`도 함께 삭제).
</details>

### 최종 E2E 검증

| 단계 | 결과 |
|---|---|
| Supabase → Brevo 발송 | 받은편지함 도착 (스팸함 아님) |
| 메일 링크 | 배포 사이트로 이동 (localhost 아님) |
| 토큰 | URL hash에 `access_token` 정상 발급 |
| 앱 | 로그인 상태 표시, 세션 유지 |
| 정리 | 로그아웃 후 테스트 계정 삭제 |

## 10. Next Steps

- [ ] Render Web Service → **Static Site** 전환 (잠듦 문제 해소)
- [ ] 도메인 구매 후 Brevo **DKIM/DMARC** 인증 (스팸 분류 방지)
- [ ] 인증 메일 템플릿 한국어화
- [ ] RLS 교차 테스트(사용자 A / 사용자 B / 비로그인)를 SQL 스크립트로 자동화
- [ ] Supabase CLI + GitHub Actions로 마이그레이션 자동 적용
- [ ] 회원 탈퇴 (Edge Function에서 `service_role`로 `auth.admin.deleteUser` 호출)
- [ ] 좋아요 수 비정규화, 커서 기반 페이지네이션

## 11. 배운 점

- 인증 문제는 추측하지 말고 `auth.users`의 발송·인증 시각과 Auth 로그의 `action` 필드부터 확인한다.
- Supabase는 보안을 위해 "조용히" 동작하는 경우가 있다. 허용되지 않은 redirect는 Site URL로 대체하고, 중복 가입은 성공처럼 응답한다.
- 권한은 **GRANT(테이블 접근)** 와 **RLS(행 접근)** 두 겹이다.
- 테스트 데이터(초대 계정 등)가 실제 흐름을 오염시킬 수 있으니 검증 뒤에는 반드시 정리한다.
- 환경 변수는 파일에, 명령은 터미널에. Vite는 시작할 때만 env를 읽는다.
