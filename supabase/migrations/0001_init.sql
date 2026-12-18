-- =====================================================================
-- Texturebook Lite - 초기 스키마
-- 실행 위치: Supabase Dashboard > SQL Editor > New query > 전체 붙여넣기 > Run
-- 재실행해도 안전하도록 IF NOT EXISTS / OR REPLACE / DROP ... IF EXISTS 를 사용합니다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 테이블
-- ---------------------------------------------------------------------

-- 프로필: auth.users 와 1:1 (가입 시 트리거로 자동 생성)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 2 and 20),
  created_at  timestamptz not null default now()
);

-- 게시글: 책 제목 + 인상 깊은 구절 + 한 줄 감상
create table if not exists public.posts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  book_title  text not null check (char_length(book_title) between 1 and 100),
  quote       text not null check (char_length(quote) between 1 and 1000),
  comment     text check (char_length(comment) <= 500),
  created_at  timestamptz not null default now()
);

-- 좋아요: (user_id, post_id) 복합 PK 로 1인 1회 보장 (중복 클릭 race condition 을 DB 가 차단)
create table if not exists public.likes (
  user_id     uuid   not null references public.profiles (id) on delete cascade,
  post_id     bigint not null references public.posts (id)    on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- ---------------------------------------------------------------------
-- 2. 인덱스
-- ---------------------------------------------------------------------
create index if not exists idx_posts_created_at on public.posts (created_at desc); -- 최신순 피드
create index if not exists idx_posts_user_id    on public.posts (user_id);         -- 내 글 / FK
create index if not exists idx_likes_post_id    on public.likes (post_id);         -- 게시글별 집계

-- ---------------------------------------------------------------------
-- 3. 가입 시 프로필 자동 생성 트리거
--    이메일 인증 전에는 클라이언트 세션이 없어 RLS 때문에 profiles insert 가 실패하므로
--    DB 내부(security definer)에서 생성합니다.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nickname text;
begin
  v_nickname := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    split_part(new.email, '@', 1)
  );
  -- 길이 제약(2~20자) 보정
  if char_length(v_nickname) < 2 then
    v_nickname := v_nickname || '_reader';
  end if;
  v_nickname := left(v_nickname, 20);

  insert into public.profiles (id, nickname) values (new.id, v_nickname);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 4. RLS (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.posts    enable row level security;
alter table public.likes    enable row level security;

-- profiles: 누구나 조회 / 본인만 수정 (생성은 트리거 담당)
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles
  for select using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- posts: 누구나 조회 / 로그인 사용자가 본인 명의로만 작성·수정·삭제
drop policy if exists "posts_select_all" on public.posts;
create policy "posts_select_all" on public.posts
  for select using (true);

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own" on public.posts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- likes: 누구나 조회 / 본인 좋아요만 추가·취소
drop policy if exists "likes_select_all" on public.likes;
create policy "likes_select_all" on public.likes
  for select using (true);

drop policy if exists "likes_insert_own" on public.likes;
create policy "likes_insert_own" on public.likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "likes_delete_own" on public.likes;
create policy "likes_delete_own" on public.likes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 5. 피드 View: 작성자 닉네임 + 좋아요 수 집계
--    security_invoker = true → View 를 조회하는 사용자 권한으로 RLS 적용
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
  count(l.post_id)::int as like_count
from public.posts p
join public.profiles pr on pr.id = p.user_id
left join public.likes l on l.post_id = p.id
group by p.id, pr.nickname;
