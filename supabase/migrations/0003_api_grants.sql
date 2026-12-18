-- =====================================================================
-- 0003: API 역할별 테이블 권한(GRANT) 명시
--
-- 배경: 프로젝트 생성 시 "Grant API access to new tables" 옵션이 꺼져 있으면
--       anon / authenticated 역할이 테이블 자체에 접근하지 못해 permission denied 가 발생합니다.
--       RLS 는 "어떤 행"을, GRANT 는 "어떤 테이블·작업"을 허용하는 두 겹의 권한입니다.
-- 원칙: 비로그인(anon)은 조회만, 로그인(authenticated)은 기능에 필요한 쓰기만 허용 (최소 권한)
-- 실행: SQL Editor 에서 실행 (재실행 안전)
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- 조회: 피드는 비로그인도 볼 수 있음 (행 단위 제한은 RLS 가 담당)
grant select on public.profiles, public.posts, public.likes, public.feed_posts
  to anon, authenticated;

-- 쓰기: 로그인 사용자에게 필요한 작업만
grant update on public.profiles to authenticated;          -- 닉네임 수정 (생성은 트리거)
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.likes to authenticated;      -- 좋아요는 수정 없이 추가/취소만
