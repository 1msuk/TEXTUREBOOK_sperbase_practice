import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';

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

  // 이미 가입된 이메일이면 Supabase 는 계정 존재 여부를 숨기기 위해(이메일 열거 공격 방지)
  // 오류 대신 identities 가 빈 배열인 가짜 user 를 돌려주고 메일도 보내지 않습니다.
  // 이를 구분하지 않으면 "인증 메일을 보냈어요"라는 잘못된 안내가 나갑니다.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new AppError(
      '이미 가입된 이메일이에요. 로그인하거나, 인증 전이라면 인증 메일을 다시 받아 주세요.',
      null,
      'user_already_exists',
    );
  }

  // 이메일 인증이 켜져 있으면 session 이 null 로 돌아옵니다.
  return { needsEmailConfirm: !data.session };
}

/**
 * 가입 인증 메일 재발송. Supabase 정책상 같은 주소로는 60초에 한 번만 가능합니다.
 */
export async function resendConfirmation(email) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw toAppError(error, '인증 메일을 다시 보내지 못했어요.');
}

export async function signIn({ email, password }) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const appError = toAppError(error, '로그인에 실패했어요.');
    // 버전에 따라 code 가 없을 수 있어 메시지로도 판별
    if (error.code === 'email_not_confirmed' || error.message?.includes('Email not confirmed')) {
      appError.code = 'email_not_confirmed';
    }
    throw appError;
  }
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
