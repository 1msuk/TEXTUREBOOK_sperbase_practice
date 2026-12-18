import { supabase } from '../lib/supabase';
import { toAppError } from './errors';

/**
 * 회원가입. nickname 은 user_metadata 로 전달되고,
 * DB 트리거(handle_new_user)가 profiles 행을 자동 생성합니다.
 */
export async function signUp({ email, password, nickname }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nickname },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw toAppError(error, '회원가입에 실패했어요.');
  // 이메일 인증이 켜져 있으면 session 이 null 로 돌아옵니다.
  return { needsEmailConfirm: !data.session };
}

export async function signIn({ email, password }) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toAppError(error, '로그인에 실패했어요.');
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw toAppError(error, '로그아웃에 실패했어요.');
}

export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nickname')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw toAppError(error, '프로필을 불러오지 못했어요.');
  return data;
}
