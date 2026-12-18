-- =====================================================================
-- Texturebook Lite - 0004: 관리자 · 게시물 제한 · 감정 표현 · 댓글 · 사진 · 보안 보강
-- 실행 위치: Supabase Dashboard > SQL Editor > New query > 전체 붙여넣기 > Run
-- 선행 조건: 0001 ~ 0003 실행 완료
--
-- 안전 원칙
--   * 기존 테이블/컬럼/데이터는 삭제하거나 이름을 바꾸지 않습니다. (추가만)
--   * feed_posts View 는 기존 컬럼 순서를 그대로 두고 뒤에 컬럼만 덧붙입니다.
--     → 이전 버전 프론트엔드도 이 SQL 실행 후 그대로 동작합니다.
--   * IF NOT EXISTS / OR REPLACE / DROP ... IF EXISTS 로 여러 번 실행해도 안전합니다.
--   * 전체가 하나의 트랜잭션이라 중간에 실패하면 아무것도 바뀌지 않습니다.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. 관리자
--    profiles 에 is_admin 컬럼을 두면 profiles_update_own 정책 때문에 본인이 스스로
--    관리자가 될 수 있으므로, 쓰기 정책이 하나도 없는 별도 테이블로 분리합니다.
--    (관리자 지정은 SQL Editor 에서만 가능)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

drop policy if exists "admins_select_all" on public.admins;
create policy "admins_select_all" on public.admins
  for select using (true);  -- 누가 관리자인지는 공개 정보 (배지 표시용). insert/update/delete 정책 없음 = 클라이언트 쓰기 불가

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = uid);
$$;

-- ---------------------------------------------------------------------
-- 2. 예약 닉네임 (관리자 사칭 방지)
-- ---------------------------------------------------------------------
create or replace function public.is_reserved_nickname(name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(coalesce(name, ''), '\s', '', 'g'))
         in ('관리자', '운영자', 'admin', 'administrator');
$$;

-- 가입 트리거 (0002_privacy_nickname 버전 유지 + 예약 닉네임 차단)
--   닉네임이 없거나, 길이(2~20자)를 벗어나거나, 예약어면 가입을 실패시키지 않고
--   이메일과 무관한 무작위 닉네임('독자_xxxx')을 부여합니다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nickname text;
begin
  v_nickname := nullif(trim(new.raw_user_meta_data ->> 'nickname'), '');

  if v_nickname is null
     or char_length(v_nickname) not between 2 and 20
     or public.is_reserved_nickname(v_nickname) then
    v_nickname := '독자_' || left(replace(gen_random_uuid()::text, '-', ''), 4);
  end if;

  insert into public.profiles (id, nickname) values (new.id, v_nickname);
  return new;
end;
$$;

-- 프로필 수정 보호: id/created_at 고정, 관리자가 아니면 예약 닉네임 금지
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  if public.is_reserved_nickname(new.nickname) and not public.is_admin(new.id) then
    raise exception 'RESERVED_NICKNAME' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------
-- 3. 게시글: 사진 경로 컬럼 + 작성 규칙 (5개 제한, 시각 위조 방지, 사진 경로 검증)
-- ---------------------------------------------------------------------
alter table public.posts
  add column if not exists image_paths text[] not null default '{}';

alter table public.posts drop constraint if exists posts_image_paths_max3;
alter table public.posts
  add constraint posts_image_paths_max3 check (cardinality(image_paths) <= 3);

create or replace function public.enforce_post_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count int;
begin
  -- 클라이언트가 보낸 created_at 은 무시 (미래 시각으로 피드 상단 고정하는 것 방지)
  new.created_at := now();

  -- 사진 경로는 반드시 본인 폴더('<user_id>/파일명') 아래여야 함
  new.image_paths := coalesce(new.image_paths, '{}');
  if exists (
    select 1 from unnest(new.image_paths) as p(path)
    where p.path not like new.user_id::text || '/%'
       or p.path like '%..%'
       or p.path like '%/%/%'
  ) then
    raise exception 'INVALID_IMAGE_PATH' using errcode = 'P0001';
  end if;

  -- 일반 회원은 게시글 최대 5개 (관리자는 무제한)
  if not public.is_admin(new.user_id) then
    -- 같은 사용자가 동시에 여러 번 올려도 개수를 정확히 세도록 사용자 단위 잠금
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
    select count(*) into v_count from public.posts where user_id = new.user_id;
    if v_count >= 5 then
      raise exception 'POST_LIMIT_REACHED' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists posts_enforce_insert on public.posts;
create trigger posts_enforce_insert
  before insert on public.posts
  for each row execute function public.enforce_post_insert();

-- 수정 시 작성자·작성 시각·사진은 바꿀 수 없음 (본문만 수정 가능)
create or replace function public.guard_post_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  new.image_paths := old.image_paths;
  return new;
end;
$$;

drop trigger if exists posts_guard_update on public.posts;
create trigger posts_guard_update
  before update on public.posts
  for each row execute function public.guard_post_update();

-- 관리자는 모든 게시글 삭제 가능 (기존 posts_delete_own 과 OR 로 합쳐짐)
drop policy if exists "posts_delete_admin" on public.posts;
create policy "posts_delete_admin" on public.posts
  for delete to authenticated
  using (public.is_admin((select auth.uid())));

-- ---------------------------------------------------------------------
-- 4. 감정 표현 (좋아요 / 감동 / 생각 / 아쉬워요)
--    기존 likes 테이블은 이전 버전 화면 호환을 위해 그대로 둡니다.
-- ---------------------------------------------------------------------
create table if not exists public.reactions (
  user_id    uuid   not null references public.profiles (id) on delete cascade,
  post_id    bigint not null references public.posts (id)    on delete cascade,
  kind       text   not null check (kind in ('like', 'moved', 'think', 'sad')),
  created_at timestamptz not null default now(),
  primary key (user_id, post_id, kind)
);
create index if not exists idx_reactions_post_id on public.reactions (post_id);

-- 기존 좋아요를 감정 표현 '좋아요'로 복사 (중복은 무시)
insert into public.reactions (user_id, post_id, kind, created_at)
select user_id, post_id, 'like', created_at from public.likes
on conflict do nothing;

alter table public.reactions enable row level security;

drop policy if exists "reactions_select_all" on public.reactions;
create policy "reactions_select_all" on public.reactions
  for select using (true);

drop policy if exists "reactions_insert_own" on public.reactions;
create policy "reactions_insert_own" on public.reactions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "reactions_delete_own" on public.reactions;
create policy "reactions_delete_own" on public.reactions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 5. 댓글
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.posts (id)    on delete cascade,
  user_id    uuid   not null references public.profiles (id) on delete cascade,
  body       text   not null check (char_length(trim(body)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists idx_comments_post_id on public.comments (post_id, created_at);

create or replace function public.enforce_comment_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists comments_enforce_insert on public.comments;
create trigger comments_enforce_insert
  before insert on public.comments
  for each row execute function public.enforce_comment_insert();

alter table public.comments enable row level security;

drop policy if exists "comments_select_all" on public.comments;
create policy "comments_select_all" on public.comments
  for select using (true);

drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own" on public.comments
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- 본인 댓글 또는 관리자만 삭제. (수정 정책 없음 = 수정 불가)
drop policy if exists "comments_delete_own_or_admin" on public.comments;
create policy "comments_delete_own_or_admin" on public.comments
  for delete to authenticated
  using ((select auth.uid()) = user_id or public.is_admin((select auth.uid())));

create or replace view public.post_comments
with (security_invoker = true) as
select
  c.id,
  c.post_id,
  c.user_id,
  pr.nickname,
  c.body,
  c.created_at,
  public.is_admin(c.user_id) as author_is_admin
from public.comments c
join public.profiles pr on pr.id = c.user_id;

-- ---------------------------------------------------------------------
-- 6. 피드 View: 기존 8개 컬럼은 그대로, 뒤에 새 컬럼 추가
-- ---------------------------------------------------------------------
create or replace view public.feed_posts
with (security_invoker = true) as
select
  p.id,
  p.user_id,
  pr.nickname,
  p.book_title,
  p.quote,
  p.comment,
  p.created_at,
  count(l.post_id)::int as like_count,
  -- ↓ 0004 에서 추가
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
join public.profiles pr on pr.id = p.user_id
left join public.likes l on l.post_id = p.id
group by p.id, pr.nickname;

-- ---------------------------------------------------------------------
-- 7. 사진 저장소 (Supabase Storage)
--    - 공개 읽기 버킷, 5MB 이하, JPEG/PNG/WEBP 만 허용 (SVG 차단 → 스크립트 삽입 방지)
--    - 업로드는 본인 폴더('<user_id>/...')에만, 일반 회원은 최대 20장까지
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 정책 안에서 storage.objects 를 직접 다시 조회하면 '정책 무한 재귀' 오류가 나므로 함수로 분리
create or replace function public.my_image_count()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from storage.objects o
  where o.bucket_id = 'post-images'
    and (storage.foldername(o.name))[1] = (select auth.uid())::text;
$$;

drop policy if exists "post_images_select_own" on storage.objects;
drop policy if exists "post_images_select_own_or_admin" on storage.objects;
-- (공개 버킷이라 사진 보기는 공개 URL 로 누구나 가능. 이 정책은 업로드/삭제 API 가 내부적으로 행을 조회할 때 필요)
create policy "post_images_select_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'post-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin((select auth.uid()))
    )
  );

drop policy if exists "post_images_insert_own" on storage.objects;
create policy "post_images_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (
      public.is_admin((select auth.uid()))
      or public.my_image_count() < 20
    )
  );

drop policy if exists "post_images_delete_own_or_admin" on storage.objects;
create policy "post_images_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin((select auth.uid()))
    )
  );

-- ---------------------------------------------------------------------
-- 8. API 권한 (GRANT) - 0003 과 같은 최소 권한 원칙
--    이 프로젝트는 새 테이블에 API 권한이 자동으로 주어지지 않으므로 명시합니다.
--    (GRANT = 어떤 테이블·작업을, RLS = 그중 어떤 행을)
-- ---------------------------------------------------------------------
grant select on public.admins, public.reactions, public.comments, public.post_comments, public.feed_posts
  to anon, authenticated;
grant insert, delete on public.reactions to authenticated;  -- 감정 표현은 추가/취소만
grant insert, delete on public.comments  to authenticated;  -- 댓글은 수정 없이 작성/삭제만
-- admins 는 조회만 (쓰기 권한 없음 → 관리자 지정은 SQL Editor 에서만)

grant execute on function public.is_admin(uuid)             to anon, authenticated;
grant execute on function public.is_reserved_nickname(text) to anon, authenticated;
grant execute on function public.my_image_count()           to authenticated;

commit;
