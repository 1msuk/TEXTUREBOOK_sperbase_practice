<div align="center">

<img src="public/favicon.svg" width="88" alt="Texturebook 마스코트" />

# Texturebook Lite

**책 속 한 문장을 나누는 텍스트 중심 북 커뮤니티**

React + Supabase(PostgreSQL)로 다시 만든 Texturebook 간소화 버전

[![Live Demo](https://img.shields.io/badge/Live_Demo-texturebook--lite.onrender.com-2C2C2C?style=for-the-badge)](https://texturebook-lite.onrender.com)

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

이후 사진 첨부, 댓글, 감정 표현, 관리자, 게시물 수 제한 같은 커뮤니티 기능을 **운영 중인 DB를 멈추지 않고** 추가했습니다. 기존 테이블과 데이터는 건드리지 않고 추가만 하는 마이그레이션을 쓰고, 실제 DB에 넣기 전에 로컬 PostgreSQL(PGlite)에서 권한·제한 시나리오 41개를 먼저 검증했습니다.

디자인은 독서 플랫폼에 어울리도록 **종이 질감과 여백**(미색 `#FAF9F6` 배경, 먹색 `#2C2C2C` 텍스트), **명조 + 고딕 조합**(Noto Serif KR + Pretendard), **서재형 카드 그리드**로 잡았습니다.

## 2. 화면

> 아래 스크린샷은 모두 가짜 데이터로 촬영했습니다. 실제 사용자 정보는 포함되어 있지 않습니다. 예시 구절은 저작권이 만료된 작품에서 짧게 인용했습니다.

| 로그인 후 피드 (관리자) | 모바일 · 다크 모드 |
|:---:|:---:|
| <img src="docs/images/feed-logged-in.png" width="520" alt="로그인 후 작성 창과 사진·감정 표현이 있는 피드" /> | <img src="docs/images/feed-mobile.png" width="240" alt="모바일 다크 모드 화면" /> |

| 이용 부탁 | 인증 링크 만료 시 재발송 안내 |
|:---:|:---:|
| <img src="docs/images/guidelines.png" width="360" alt="텍스처북 이용 부탁 안내 창" /> | <img src="docs/images/auth-resend.png" width="320" alt="인증 메일 재발송 버튼" /> |

## 3. 주요 기능

**계정**

| 기능 | 설명 |
|---|---|
| 회원가입 / 로그인 | Supabase Auth 이메일 인증. 가입하면 DB 트리거가 프로필을 자동 생성 |
| 개인정보 동의 | [필수] 개인정보 수집·이용, [필수] 만 14세 이상. 둘 다 체크해야 가입 가능. 동의 시각과 문구 버전을 `user_metadata`에 기록 |
| 인증 메일 재발송 | 미인증 로그인, 중복 가입, 만료된 링크일 때 재발송 버튼 노출 (60초 쿨다운) |
| 내 데이터 내려받기 | 내 프로필·글·댓글·감정 표현·사진 목록을 JSON 파일로 저장 (RLS로 본인 행만 조회) |
| 회원 탈퇴 | 비밀번호 재확인 + 확인 문구 입력 후 진행. 계정·프로필·감정 표현·사진은 삭제하고, 글·댓글은 작성자 연결만 끊어 '탈퇴한 독자'로 보존 (가입 동의 문구에 안내) |
| 관리자 | 관리자는 게시물 수 제한 없음, 남의 글·댓글·사진 삭제 가능, "관리자" 배지 표시. 지정은 SQL Editor에서만 가능 |

**글과 반응**

| 기능 | 설명 |
|---|---|
| 구절 작성 / 삭제 | 책 제목 + 인상 깊은 구절 + 한 줄 감상. 본인 글만 삭제 가능 (관리자는 전체) |
| 사진 첨부 | 글 하나에 최대 3장. 올리기 전에 브라우저에서 긴 변 1600px로 줄이고 JPEG로 다시 저장 (용량 절약 + 촬영 위치 GPS 등 EXIF 제거) |
| 게시물 수 제한 | 일반 회원은 계정당 5개까지. 작성 창에 `내 게시물 n / 5` 표시. 제한은 DB 트리거가 검사해 우회 불가 |
| 감정 표현 | ❤️ 좋아요 · ✨ 감동 · 🤔 생각 · 🥲 아쉬워요. 종류별로 1인 1회(복합 PK). 낙관적 업데이트 후 실패하면 롤백 |
| 댓글 | 300자. 펼칠 때 불러오기(지연 로딩). 본인 또는 관리자만 삭제, 수정 없음 |
| 피드 | 최신순 서재형 카드 그리드. `PAGE_SIZE + 1`개 조회로 COUNT 쿼리 없이 '더 보기' 판단. 긴 구절은 접어서 표시 |
| 비로그인 열람 | 로그인 없이 피드 조회 가능 (쓰기는 GRANT와 RLS로 차단) |

**화면**

| 기능 | 설명 |
|---|---|
| 다크 모드 | 헤더 버튼으로 전환. 선택은 `localStorage`에 저장하고, 선택한 적이 없으면 OS 설정을 따름. 첫 화면 깜빡임 방지 |
| 로딩 화면 | JS가 내려오기 전에도 보이도록 `index.html`에 순수 CSS로 만든 책 마스코트 스플래시. 15초가 넘으면 새로고침 안내 |
| 이용 부탁 | 화면 하단과 가입 동의란의 링크로 여는 커뮤니티 안내 창. `/#guide` 주소로 바로 열기 |

## 4. 기술 스택

| 영역 | 기술 | 선택 이유 |
|---|---|---|
| Frontend | React 18, Vite 8, Tailwind CSS 3 | 빠른 개발 서버. 색은 CSS 변수로 정의해 라이트/다크 모드를 변수 교체만으로 처리 |
| Typography | Noto Serif KR, Pretendard | 책 제목·구절은 명조, 메뉴·버튼은 고딕으로 출판사 웹진 같은 분위기 |
| Backend | Supabase (PostgreSQL, Auth, RLS, Storage) | SQL 기반 모델링과 행 단위 권한을 직접 설계하기 위해. 사진은 Storage 공개 버킷 |
| Mail | Brevo (커스텀 SMTP) | Supabase 기본 메일 서버의 발송 제한 해소 |
| Deploy | Render | GitHub 연동 자동 배포 |

## 5. 아키텍처

### 데이터 모델

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "가입 시 트리거로 생성"
    PROFILES ||--o| ADMINS : "SQL로만 지정"
    PROFILES ||--o{ POSTS : writes
    PROFILES ||--o{ REACTIONS : gives
    PROFILES ||--o{ COMMENTS : writes
    POSTS ||--o{ REACTIONS : receives
    POSTS ||--o{ COMMENTS : has
    POSTS ||--o{ LIKES : "이전 버전 호환"

    PROFILES {
        uuid id PK "auth.users.id 참조"
        text nickname "2~20자, 예약어 금지"
        timestamptz created_at
    }
    ADMINS {
        uuid user_id PK,FK
        timestamptz created_at
    }
    POSTS {
        bigint id PK
        uuid user_id FK
        text book_title "1~100자"
        text quote "1~1000자"
        text comment "0~500자, 선택"
        text_array image_paths "최대 3개, 본인 폴더만"
        timestamptz created_at "서버가 now()로 고정"
    }
    REACTIONS {
        uuid user_id PK,FK
        bigint post_id PK,FK
        text kind PK "like, moved, think, sad"
        timestamptz created_at
    }
    COMMENTS {
        bigint id PK
        bigint post_id FK
        uuid user_id FK
        text body "1~300자"
        timestamptz created_at
    }
    LIKES {
        uuid user_id PK,FK
        bigint post_id PK,FK
        timestamptz created_at
    }
```

- 이메일과 비밀번호는 Supabase Auth(`auth.users`)에만 있고, 서비스 테이블에는 `id` 참조만 둡니다.
- `feed_posts` View에서 닉네임, 감정 표현 수(`reaction_counts` JSON), 댓글 수, 관리자 여부를 한 번에 모읍니다. `security_invoker = true`로 조회하는 사용자 권한(RLS)이 그대로 적용됩니다.
- 기능을 추가할 때 `feed_posts`의 **기존 컬럼 순서는 그대로 두고 뒤에만 덧붙여서**, SQL을 먼저 실행해도 이전 버전 화면이 계속 동작하게 했습니다. 같은 이유로 `likes` 테이블도 지우지 않고 남겨 두었습니다(기존 좋아요는 `reactions`로 복사).
- 관리자 여부를 `profiles`의 컬럼으로 두면 "본인 프로필 수정" 정책 때문에 스스로 관리자가 될 수 있습니다. 그래서 쓰기 권한이 전혀 없는 `admins` 테이블로 분리했습니다.
- 사진은 Storage `post-images` 버킷의 `<user_id>/<uuid>.jpg` 경로에 저장하고, 글에는 경로만 둡니다.
- 인덱스: `posts(created_at desc)`, `posts(user_id)`, `likes(post_id)`, `reactions(post_id)`, `comments(post_id, created_at)`

### 권한 설계 (GRANT + RLS 두 겹)

| 대상 | 비로그인 (anon) | 로그인 (authenticated) | RLS / 트리거 조건 |
|---|---|---|---|
| `profiles` | 조회 | 조회, 본인 수정 | `auth.uid() = id`, 관리자가 아니면 예약 닉네임(관리자 등) 금지 |
| `posts` | 조회 | 조회, 본인 명의 작성·수정·삭제 | `auth.uid() = user_id`. 일반 회원 5개 제한, 작성 시각 위조 불가, 수정 시 작성자·시각·사진 고정 |
| `posts` (관리자) | | 모든 글 삭제 | `is_admin(auth.uid())` |
| `reactions` | 조회 | 본인 감정 표현 추가·취소 | `auth.uid() = user_id` |
| `comments` | 조회 | 본인 명의 작성, 본인 또는 관리자 삭제 | 수정 정책 없음 = 수정 불가 |
| `admins` | 조회 | 조회 | 쓰기 GRANT 없음 → SQL Editor에서만 지정 |
| Storage `post-images` | 공개 URL로 보기 | 본인 폴더에 업로드, 본인 또는 관리자 삭제 | 5MB, JPEG/PNG/WEBP만(SVG 차단), 일반 회원 최대 20장 |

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
├── lib/
│   ├── supabase.js          # 클라이언트 싱글톤 (env 누락 시 안내 화면)
│   ├── splash.js            # index.html 로딩 화면 걷어내기
│   └── time.js              # "3분 전" 상대 시간
├── services/                # 데이터 접근 계층 (UI와 분리)
│   ├── authService.js       # 가입(동의 기록), 로그인, 인증 메일 재발송, 관리자 여부
│   ├── postService.js       # 피드, 작성, 삭제, 감정 표현, 내 게시물 수
│   ├── imageService.js      # 사진 압축(EXIF 제거), 업로드, 정리
│   ├── commentService.js    # 댓글 조회, 작성, 삭제
│   └── errors.js            # Postgres/Auth/Storage 에러 → 한국어 메시지
├── hooks/
│   ├── useAuth.jsx          # 세션 + 프로필 + 관리자 여부 Context
│   ├── useFeed.js           # 피드 상태, 낙관적 감정 표현
│   └── useTheme.js          # 라이트/다크 모드
└── components/              # 화면 컴포넌트 (Composer, PostCard, CommentSection, Guidelines 등)
supabase/migrations/
├── 0001_init.sql             # 테이블, 인덱스, 트리거, RLS, View
├── 0002_privacy_nickname.sql # 기본 닉네임에서 이메일 정보 제거
├── 0003_api_grants.sql       # 역할별 GRANT
├── 0004_features.sql         # 관리자, 게시물 5개 제한, 감정 표현, 댓글, 사진(Storage), 보안 보강
└── 0005_account_deletion.sql # 회원 탈퇴 함수, 글·댓글 작성자 FK set null, '탈퇴한 독자' 표시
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
2. **SQL Editor**에서 `supabase/migrations`의 SQL을 `0001 → 0002 → 0003 → 0004 → 0005` 순서로 실행합니다.
3. **Authentication → URL Configuration**에서 Site URL과 Redirect URLs를 설정합니다. (로컬: `http://localhost:5173/**`)
4. **Project Settings → API**에서 Project URL과 anon(public) 키를 복사합니다.
5. (선택) 관리자를 지정합니다. 사이트에서 가입한 뒤, SQL Editor에서 이메일만 바꿔 실행합니다. 이 SQL은 저장소에 커밋하지 않습니다.

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;

   update public.profiles set nickname = '관리자'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

> **마이그레이션 순서 주의**: 모든 SQL 파일은 여러 번 실행해도 안전하지만, `0004` 다음에 `0002`를 다시 실행하면 가입 트리거가 예전 버전으로 돌아가 예약 닉네임 차단이 풀립니다. 항상 번호 순서대로 실행하세요.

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
| DB 변경이 있는 배포 | **SQL을 먼저 실행하고, 그다음 main에 push**합니다. Render는 main이 바뀌면 바로 배포하므로, 순서가 바뀌면 새 화면이 아직 없는 테이블을 찾다가 오류가 납니다. SQL 실행 전에 코드를 공유해야 하면 main이 아닌 브랜치로 push합니다. |

## 8. 보안과 개인정보

강의 자료 "데이터베이스 테이블 설계와 개인정보 보호" 체크리스트를 기준으로 점검했습니다.

| 항목 | 적용 내용 |
|---|---|
| 키 관리 | 프론트엔드에는 anon 키만 사용. `service_role` 키는 사용하지 않음. 실제 값은 `.env.local`에만 두고 `.env.example`에는 예시 값만 둠 |
| 인증 정보 분리 | 이메일·비밀번호는 Supabase Auth에만 저장. 서비스 테이블에는 `auth.users.id` 참조만 둠 |
| 최소 노출 | 공개 테이블(`profiles`)에 이메일 정보를 복제하지 않음. 기본 닉네임은 무작위 생성 |
| 권한 | GRANT로 역할별 작업을 제한하고, RLS로 행 단위 소유권을 검증 |
| 이메일 열거 방지 | 인증 메일 재발송 결과 문구를 계정 존재 여부와 관계없이 동일하게 표시 |
| 동의 | 가입 시 개인정보 수집·이용과 만 14세 이상 확인을 필수로 받고, 동의 시각·버전을 기록 |
| 관리자 권한 | 쓰기 권한이 없는 `admins` 테이블로 분리해 스스로 관리자가 될 수 없음. "관리자"·"admin" 등 예약 닉네임은 화면과 DB 트리거 두 곳에서 차단 |
| 파기 (회원 탈퇴) | `service_role` 없이 `security definer` 함수가 **본인 계정만**(`auth.uid()`) 삭제. 사진이 하나라도 남아 있으면 DB가 탈퇴를 거부(`IMAGES_REMAIN`)해 사진만 남는 파기 누락을 막음. 남는 글·댓글은 FK `on delete set null`로 작성자와의 연결을 끊음. 탈퇴 전 비밀번호를 다시 확인 |
| 위조 방지 | 작성 시각(`created_at`)은 서버가 정함 (미래 시각으로 피드 상단 고정 방지). 수정 시 작성자·시각·사진 변경 불가 |
| 스팸 방지 | 일반 회원 게시글 5개, 사진 20장 제한. 동시 요청에도 개수가 정확하도록 사용자 단위 잠금(`pg_advisory_xact_lock`) |
| 사진 | 본인 폴더에만 업로드, 경로 조작(`..`) 차단, SVG 차단(스크립트 삽입 방지), 5MB 제한. 업로드 전 EXIF(촬영 위치 GPS 등) 제거 |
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

### 기능 추가 (운영 중인 DB에 `0004` 적용)

`0004_features.sql`은 실제 DB에 넣기 전에 **PGlite(브라우저·Node에서 도는 진짜 PostgreSQL)** 에 Supabase 환경을 흉내 내어 검증했습니다. `auth.uid()`, `anon`/`authenticated` 역할, `storage` 스키마를 만들고, 실제 DB와 같은 조건(자동 GRANT 꺼짐, 0001~0003 적용, 기존 데이터 있음)에서 0004를 **두 번** 실행한 뒤 권한·제한 시나리오 41개를 돌렸습니다. 아래 12~14번은 이 테스트가 운영 DB에 들어가기 전에 잡아낸 문제입니다.

<details>
<summary><b>12. 사진 업로드 정책이 "무한 재귀" 오류를 냄</b></summary>

- **증상**: `infinite recursion detected in policy for relation "objects"`
- **원인**: "1인 최대 20장"을 검사하려고 `storage.objects`의 INSERT 정책 안에서 `storage.objects`를 다시 조회했습니다. 이대로 운영에 넣었다면 **모든 사진 업로드가 실패**했을 것입니다.
- **해결**: 개수 세기를 `security definer` 함수 `my_image_count()`로 분리하고, 정책은 그 함수를 호출하게 했습니다.
</details>

<details>
<summary><b>13. 새 테이블에 GRANT가 없어 permission denied</b></summary>

- **원인**: 이 프로젝트는 "새 테이블에 API 권한 자동 부여"가 꺼진 상태로 운영되어 왔습니다(6번). 처음 작성한 0004에는 `reactions`, `comments`, `admins`에 대한 GRANT가 없었습니다.
- **발견**: 테스트 환경의 기본 권한을 실제 DB처럼 끄고 다시 돌리자 드러났습니다.
- **해결**: 0003과 같은 최소 권한 원칙으로 GRANT를 명시했습니다. `admins`는 조회만 허용해 쓰기 경로 자체를 없앴습니다.
</details>

<details>
<summary><b>14. 관리자가 남의 사진을 지울 수 없음</b></summary>

- **원인**: PostgreSQL에서 행을 삭제하려면 DELETE 정책뿐 아니라 그 행을 **조회할 권한(SELECT 정책)** 도 있어야 합니다. 사진 SELECT 정책이 "본인 폴더만"이었습니다.
- **해결**: SELECT 정책에 `or is_admin(auth.uid())`를 추가했습니다. 공개 버킷이라 사진 보기는 원래 누구나 가능하고, 이 정책은 업로드·삭제 API가 내부적으로 쓰는 용도입니다.
</details>

<details>
<summary><b>15. 다른 작업과 동시에 저장소가 바뀜 (병합 충돌)</b></summary>

- **상황**: 기능을 만드는 동안 다른 작업에서 인증 메일 재발송, `0002`·`0003` SQL, Vite 8 업그레이드가 먼저 GitHub에 올라갔습니다.
- **위험**: 새 SQL이 `0002`에서 고친 가입 트리거(이메일 미사용 닉네임)를 예전 버전으로 덮어쓸 뻔했습니다. 파일 번호도 `0002`로 겹쳤습니다.
- **해결**: 최신 main 위로 rebase하고, 겹친 파일(`AuthCard.jsx`, `authService.js`, `errors.js`)은 양쪽 기능을 모두 살려 합쳤습니다. 새 SQL은 `0004`로 이름을 바꾸고, 가입 트리거는 `0002` 버전에 예약 닉네임 검사만 더했습니다.
- **교훈**: 커밋·push 전에는 항상 `git fetch` 후 `origin/main`과 비교합니다.
</details>

<details>
<summary><b>16. SQL보다 코드를 먼저 배포하면 사이트가 깨짐</b></summary>

- **원인**: Render는 main이 바뀌면 바로 배포합니다. 새 화면은 `reactions`, `comments` 테이블을 쓰는데, SQL을 실행하기 전이면 그 테이블이 없습니다.
- **해결**: 코드는 먼저 별도 브랜치로 push했습니다. 그다음 SQL을 실행하고, anon 키로 REST를 호출해 새 테이블·View·버킷·관리자 지정이 모두 들어간 것을 확인한 뒤에 main에 합쳤습니다.
- **호환성**: 반대로 SQL만 먼저 실행된 상태에서는 이전 화면이 그대로 동작하도록 `feed_posts`의 기존 컬럼과 `likes` 테이블을 유지했습니다(테스트로 확인).
</details>

<details>
<summary><b>17. 안내 창 글자가 가운데 정렬되고 흐리게 보임</b></summary>

- **원인**: 이용 부탁 창이 화면 하단(footer) 요소 안에서 렌더링되어, footer의 `text-center`, 흐린 글자색이 그대로 상속됐습니다.
- **해결**: `createPortal`로 `document.body`에 직접 렌더링하게 바꿨습니다.
</details>

## 10. Next Steps

- [ ] Render Web Service → **Static Site** 전환 (잠듦 문제 해소)
- [x] **회원 탈퇴** + 내 데이터 내려받기 (`0005`). Edge Function 대신 `security definer` 함수로 구현해 `service_role` 키를 쓰지 않음. 글·댓글은 '탈퇴한 독자'로 보존
- [ ] 탈퇴 도중 사진은 지워졌는데 계정 삭제가 실패하는 경우를 서버 쪽 작업 큐로 보완
- [ ] 비밀번호 최소 길이 8자 + 유출 비밀번호 차단 (Supabase Auth 설정)
- [ ] 글·댓글 신고 기능, 댓글 작성 빈도 제한
- [ ] 글 삭제 시 사진 정리를 DB 쪽에서 보장 (지금은 화면에서 정리하므로 실패하면 사진이 남을 수 있음)
- [ ] 도메인 구매 후 Brevo **DKIM/DMARC** 인증 (스팸 분류 방지)
- [ ] 인증 메일 템플릿 한국어화
- [ ] PGlite 권한 테스트를 저장소에 넣고 GitHub Actions에서 자동 실행
- [ ] Supabase CLI + GitHub Actions로 마이그레이션 자동 적용
- [ ] 감정 표현 수 비정규화, 커서 기반 페이지네이션

## 11. 배운 점

- 인증 문제는 추측하지 말고 `auth.users`의 발송·인증 시각과 Auth 로그의 `action` 필드부터 확인한다.
- Supabase는 보안을 위해 "조용히" 동작하는 경우가 있다. 허용되지 않은 redirect는 Site URL로 대체하고, 중복 가입은 성공처럼 응답한다.
- 권한은 **GRANT(테이블 접근)** 와 **RLS(행 접근)** 두 겹이다.
- 테스트 데이터(초대 계정 등)가 실제 흐름을 오염시킬 수 있으니 검증 뒤에는 반드시 정리한다.
- 환경 변수는 파일에, 명령은 터미널에. Vite는 시작할 때만 env를 읽는다.
- 운영 중인 DB는 **추가만 하는 마이그레이션**으로 바꾼다. View는 기존 컬럼 뒤에만 덧붙이면 이전 화면이 깨지지 않는다.
- SQL은 운영에 넣기 전에 PGlite로 실제와 같은 조건(권한 설정, 기존 데이터)을 재현해 돌려 본다. RLS 재귀, GRANT 누락처럼 눈으로는 놓치기 쉬운 문제가 바로 드러난다.
- 권한이 걸린 값(관리자 여부)은 사용자가 수정할 수 있는 행에 두지 않는다.
- 클라이언트가 보낸 값은 믿지 않는다. 작성 시각, 작성자, 개수 제한은 DB 트리거가 최종 결정한다.
- 배포 순서도 설계다. DB를 먼저 바꾸고, 확인하고, 그다음 화면을 배포한다.
