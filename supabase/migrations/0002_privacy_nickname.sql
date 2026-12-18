-- =====================================================================
-- 0002: 닉네임 기본값에서 이메일 정보 제거 (개인정보 최소 수집)
--
-- 문제: 0001 의 handle_new_user 는 닉네임이 비어 있으면 이메일 '@' 앞부분을 닉네임으로 사용했습니다.
--       profiles 는 누구나 조회할 수 있으므로 이메일 일부가 공개 테이블에 복제되는 셈이었습니다.
-- 조치: 기본 닉네임을 '독자_' + 무작위 4자리로 변경하고, 기존에 그렇게 생성된 닉네임도 교체합니다.
-- 실행: 0001 을 이미 실행했다면 SQL Editor 에서 이 파일만 실행하세요. (재실행 안전)
-- =====================================================================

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

  -- 닉네임이 없거나 길이 제약(2~20자)을 벗어나면 이메일과 무관한 무작위 닉네임 부여
  if v_nickname is null or char_length(v_nickname) not between 2 and 20 then
    v_nickname := '독자_' || left(replace(gen_random_uuid()::text, '-', ''), 4);
  end if;

  insert into public.profiles (id, nickname) values (new.id, v_nickname);
  return new;
end;
$$;

-- 기존 데이터 정리: 이메일 앞부분과 같은(또는 그걸 잘라 만든) 닉네임을 무작위 닉네임으로 교체
update public.profiles p
set nickname = '독자_' || left(replace(gen_random_uuid()::text, '-', ''), 4)
from auth.users u
where u.id = p.id
  and (
    p.nickname = left(split_part(u.email, '@', 1), 20)
    or p.nickname = left(split_part(u.email, '@', 1) || '_reader', 20)
  );
