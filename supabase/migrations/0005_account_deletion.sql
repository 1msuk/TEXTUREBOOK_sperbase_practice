-- =====================================================================
-- 0005: 회원 탈퇴 (계정 정보 파기 + 글·댓글은 '탈퇴한 독자'로 보존)
--
-- 탈퇴하면
--   삭제: 계정(auth.users), 프로필, 감정 표현·좋아요, 관리자 지정, 올린 사진 파일
--   보존: 쓴 글과 댓글 (작성자 연결을 끊고 '탈퇴한 독자'로 표시, 글에 붙은 사진 정보는 비움)
--
-- 설계 원칙
--   1) service_role 키를 쓰지 않습니다. security definer 함수가 auth.uid() 본인 계정만 지웁니다.
--   2) 사진 파일은 Storage API 로만 지울 수 있으므로 앱이 먼저 지우고,
--      이 함수는 사진이 하나도 남지 않았을 때만 계정을 삭제합니다. (사진만 남는 파기 누락 방지)
--   3) posts·comments 의 작성자 FK 를 on delete set null 로 바꿔, 프로필이 지워질 때 글은 남깁니다.
--
-- 실행: SQL Editor 에서 실행 (여러 번 실행해도 안전)
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. 글·댓글 작성자 FK: cascade → set null (탈퇴해도 글은 남음)
-- ---------------------------------------------------------------------
alter table public.posts alter column user_id drop not null;
alter table public.posts drop constraint if exists posts_user_id_fkey;
alter table public.posts
  add constraint posts_user_id_fkey
  foreign key (user_id) references public.profiles (id) on delete set null;

alter table public.comments alter column user_id drop not null;
alter table public.comments drop constraint if exists comments_user_id_fkey;
alter table public.comments
  add constraint comments_user_id_fkey
  foreign key (user_id) references public.profiles (id) on delete set null;

-- ---------------------------------------------------------------------
-- 2. 글 수정 보호 트리거에 '탈퇴 처리' 예외 추가
--    FK 의 set null 도 UPDATE 라서 이 트리거를 거칩니다. 예외가 없으면 작성자가 되돌려져 탈퇴가 실패합니다.
--    예외 조건: 작성자를 비우려 하고(new.user_id is null) + 원래 작성자의 프로필이 이미 삭제됨
--    → 이 조건은 탈퇴(프로필 삭제) 중에만 참이므로, 일반 사용자가 작성자를 지우는 데 악용할 수 없습니다.
-- ---------------------------------------------------------------------
create or replace function public.guard_post_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is null
     and old.user_id is not null
     and not exists (select 1 from public.profiles pr where pr.id = old.user_id) then
    -- 탈퇴 처리: 작성자 연결만 끊고, 이미 지운 사진 경로는 비움
    new.id := old.id;
    new.created_at := old.created_at;
    new.image_paths := '{}';
    return new;
  end if;

  -- 평소: 작성자·작성 시각·사진은 바꿀 수 없음 (본문만 수정 가능)
  new.id := old.id;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  new.image_paths := old.image_paths;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. 피드·댓글 View: 작성자가 없으면 '탈퇴한 독자'로 표시
--    (inner join 이면 탈퇴자의 글이 피드에서 사라지므로 left join, 컬럼 순서·이름은 그대로)
-- ---------------------------------------------------------------------
create or replace view public.feed_posts
with (security_invoker = true) as
select
  p.id,
  p.user_id,
  coalesce(pr.nickname, '탈퇴한 독자') as nickname,
  p.book_title,
  p.quote,
  p.comment,
  p.created_at,
  count(l.post_id)::int as like_count,
  p.image_paths,
  public.is_admin(p.user_id) as author_is_admin,
  (select count(*)::int from public.comments c where c.post_id = p.id) as comment_count,
  coalesce(
    (select jsonb_object_agg(s.kind, s.cnt)
       from (select r.kind, count(*)::int as cnt
               from public.reactions r
              where r.post_id = p.id
              group by r.kind) s),
    '{}'::jsonb
  ) as reaction_counts
from public.posts p
left join public.profiles pr on pr.id = p.user_id
left join public.likes l on l.post_id = p.id
group by p.id, pr.nickname;

create or replace view public.post_comments
with (security_invoker = true) as
select
  c.id,
  c.post_id,
  c.user_id,
  coalesce(pr.nickname, '탈퇴한 독자') as nickname,
  c.body,
  c.created_at,
  public.is_admin(c.user_id) as author_is_admin
from public.comments c
left join public.profiles pr on pr.id = c.user_id;

-- ---------------------------------------------------------------------
-- 4. 탈퇴 함수
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001';
  end if;

  -- 사진이 하나라도 남아 있으면 탈퇴를 진행하지 않음 (앱이 먼저 Storage API 로 삭제)
  if exists (
    select 1 from storage.objects o
    where o.bucket_id = 'post-images'
      and (storage.foldername(o.name))[1] = v_uid::text
  ) then
    raise exception 'IMAGES_REMAIN' using errcode = 'P0001';
  end if;

  -- 계정 삭제 → profiles 삭제(cascade)
  --   → reactions · likes · admins 삭제(cascade), posts · comments 는 작성자만 비움(set null)
  delete from auth.users where id = v_uid;
end;
$$;

-- 로그인한 사용자만 호출 가능 (기본 PUBLIC 실행 권한 제거)
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
