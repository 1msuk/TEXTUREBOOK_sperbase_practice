# 📖 Texturebook Lite

> 책 속 한 문장을 나누는 텍스트 중심 북 커뮤니티 — **React + Supabase(PostgreSQL)** 버전

기존 Firebase(Firestore) 기반 Texturebook을 **관계형 DB + Row Level Security** 구조로 다시 구현한 연습 프로젝트입니다.
같은 서비스를 NoSQL과 RDB 양쪽으로 설계해 보며 데이터 모델링과 권한 설계의 차이를 비교하는 것이 목표입니다.

## ✨ 기능

| 기능 | 설명 |
|---|---|
| 이메일 회원가입 / 로그인 | Supabase Auth, 가입 시 DB 트리거로 프로필 자동 생성 |
| 구절 작성 / 삭제 | 책 제목 + 인상 깊은 구절 + 한 줄 감상, 본인 글만 삭제 가능 |
| 좋아요 | 1인 1회(복합 PK), 낙관적 업데이트 + 실패 시 롤백 |
| 피드 | 최신순, `PAGE_SIZE + 1` 조회로 COUNT 쿼리 없이 '더 보기' 판단 |
| 비로그인 열람 | 로그인 없이 피드 조회 가능 (쓰기는 RLS로 차단) |

## 🛠 Tech Stack

- **Frontend**: React 18, Vite 8, Tailwind CSS 3 (Node 20.19+ 또는 22.12+)
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Deploy**: Vercel (권장)

## 🗂 프로젝트 구조

```
src/
├── lib/supabase.js          # 클라이언트 싱글톤 (env 누락 시 안내 화면)
├── services/                # 데이터 접근 계층 (UI와 분리)
│   ├── authService.js
│   ├── postService.js
│   └── errors.js            # Postgres/Auth 에러 → 사용자 메시지 매핑
├── hooks/
│   ├── useAuth.jsx          # 세션 + 프로필 Context
│   └── useFeed.js           # 피드 상태, 낙관적 좋아요
└── components/              # 프레젠테이션 컴포넌트
supabase/migrations/
└── 0001_init.sql            # 스키마, 인덱스, 트리거, RLS, View
```

## 🧱 데이터 모델

```
auth.users 1 ── 1 profiles 1 ── N posts
                   │                │
                   └── N likes N ───┘   (PK: user_id + post_id)
```

- `feed_posts` View에서 닉네임 JOIN + 좋아요 수 집계 (`security_invoker = true`로 RLS 유지)
- 인덱스: `posts(created_at desc)`, `posts(user_id)`, `likes(post_id)`

## 🚀 로컬 실행

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정 (.env.local 은 .gitignore 대상)
cp .env.example .env.local
# → VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 입력

# 3. Supabase SQL Editor 에서 아래 순서대로 실행
#    supabase/migrations/0001_init.sql
#    supabase/migrations/0002_privacy_nickname.sql

# 4. 개발 서버
npm run dev
```

## 🔐 보안

- 모든 테이블 RLS 활성화, 쓰기 정책은 `auth.uid() = user_id` 로 소유권 검증
- `anon key` 만 프론트엔드에서 사용 (공개 전제 키). `service_role` 키는 사용하지 않음
- 환경 변수는 `.env.local` 로 분리하고 Git 추적에서 제외
- 공개 테이블(`profiles`)에는 이메일 등 식별 정보를 복제하지 않음. 기본 닉네임은 무작위 생성 (`0002`)
- 배포 환경에서는 에러 원문 대신 에러 코드만 콘솔에 기록

### 커밋 전 보안 점검 기록

| 점검 항목 | 결과 |
|---|---|
| `.env*` 파일 Git 추적 여부 (`.env.example` 제외) | 없음 |
| 커밋 이력 전체 키 패턴 검색 (JWT, `sb_publishable/secret`, DB 연결 문자열, GitHub·Google·OpenAI 토큰) | 없음 |
| 코드 내 URL·키 하드코딩 | 없음 |
| `dangerouslySetInnerHTML`, `eval` 사용 (XSS) | 없음 (React 기본 이스케이프 사용) |
| `npm audit` | 0건 (Vite 5 → 8 업그레이드로 dev 서버 취약점 GHSA-67mh-4wv8-2f99 해소) |

## 🧯 Troubleshooting

**`new row violates row-level security policy` (42501)**
이메일 인증 전에는 세션이 없어 클라이언트에서 `profiles` insert 가 RLS에 막혔습니다.
프로필 생성을 `auth.users` AFTER INSERT 트리거(`security definer`, `search_path = ''`)로 옮겨 해결했습니다.

## 🗺 Next Steps

- [ ] 좋아요 수 비정규화(카운터 컬럼 + 트리거)로 피드 집계 비용 절감
- [ ] offset → 커서 기반 페이지네이션
- [ ] 글 수정, 내 서재(내가 쓴 글) 페이지
- [ ] `tsvector` + GIN 인덱스 기반 구절 검색
- [ ] Supabase CLI 마이그레이션 + GitHub Actions CI/CD
