-- =====================================================================
-- 0005: 회원 탈퇴 (개인정보 파기)
--
-- 동의 문구의 "탈퇴 요청 시 지체 없이 파기"를 실제로 이행하는 함수입니다.
--
-- 설계 원칙
--   1) service_role 키를 어디에도 쓰지 않습니다. 대신 security definer 함수가
--      "본인 계정만" 지울 수 있게 범위를 auth.uid() 로 고정합니다.
--   2) 사진 파일은 Storage API 로만 지울 수 있으므로(SQL 직접 삭제 불가), 앱이 먼저 지우고
--      이 함수는 "남은 사진이 없을 때만" 계정을 삭제합니다. → 사진만 남는 파기 누락을 DB 가 차단
--   3) auth.users 행을 지우면 on delete cascade 로
--      profiles → posts · likes · reactions · comments · admins 가 함께 삭제됩니다.
--
-- 실행: SQL Editor 에서 실행 (재실행 안전, 기존 데이터 변경 없음)
-- =====================================================================

begin;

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

  -- 계정 삭제 → 연결된 서비스 데이터는 FK cascade 로 함께 삭제
  delete from auth.users where id = v_uid;
end;
$$;

-- 로그인한 사용자만 호출 가능 (기본 PUBLIC 실행 권한 제거)
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
