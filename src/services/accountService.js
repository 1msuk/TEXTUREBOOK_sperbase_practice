import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';
import { BUCKET } from './imageService';

const LIST_PAGE = 100; // Storage list 1회 최대 조회 수

/** 내 사진 폴더(<user_id>/)의 파일 경로를 모두 가져옵니다. (Storage RLS: 본인 폴더만 조회 가능) */
async function listMyImagePaths(userId) {
  const paths = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(userId, { limit: LIST_PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw toAppError(error, '사진 목록을 불러오지 못했어요.');
    paths.push(...data.filter((f) => f.id).map((f) => `${userId}/${f.name}`)); // id 없는 항목은 폴더 표시용
    if (data.length < LIST_PAGE) return paths;
  }
}

/**
 * 내 데이터 내려받기 (JSON).
 * RLS 가 허용하는 "본인 행"만 조회하므로 다른 사람의 정보는 포함되지 않습니다.
 */
export async function exportMyData(user) {
  const uid = user.id;
  const [profile, posts, comments, reactions, images] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
    supabase.from('posts').select('*').eq('user_id', uid).order('created_at'),
    supabase.from('comments').select('*').eq('user_id', uid).order('created_at'),
    supabase.from('reactions').select('*').eq('user_id', uid).order('created_at'),
    listMyImagePaths(uid).then((data) => ({ data, error: null })),
  ]);
  const failed = [profile, posts, comments, reactions].find((r) => r.error);
  if (failed) throw toAppError(failed.error, '데이터를 불러오지 못했어요.');

  const payload = {
    exported_at: new Date().toISOString(),
    account: {
      email: user.email,
      created_at: user.created_at,
      privacy_agreed_at: user.user_metadata?.privacy_agreed_at ?? null,
      privacy_version: user.user_metadata?.privacy_version ?? null,
    },
    profile: profile.data,
    posts: posts.data,
    comments: comments.data,
    reactions: reactions.data,
    images: images.data,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `texturebook-my-data-${payload.exported_at.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  return { posts: posts.data.length, comments: comments.data.length, images: images.data.length };
}

/** 탈퇴 전 본인 확인: 비밀번호를 다시 입력받아 검증합니다. (켜 둔 화면을 다른 사람이 쓰는 경우 방지) */
async function verifyPassword(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new AppError(
      error.message?.includes('Invalid login credentials') ? '비밀번호가 올바르지 않아요.' : toAppError(error).message,
      error,
    );
  }
}

/**
 * 회원 탈퇴.
 * 순서가 중요합니다: 본인 확인 → 사진 파일 삭제(Storage API) → 계정 삭제(DB 함수) → 로그아웃
 * 글·댓글은 DB 에서 작성자 연결만 끊겨 '탈퇴한 독자'로 남습니다. (0005_account_deletion.sql)
 * DB 함수는 사진이 남아 있으면 IMAGES_REMAIN 으로 거부하므로, 사진만 남는 파기 누락이 생기지 않습니다.
 */
export async function deleteMyAccount({ user, password }) {
  await verifyPassword(user.email, password);

  const paths = await listMyImagePaths(user.id);
  for (let i = 0; i < paths.length; i += LIST_PAGE) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + LIST_PAGE));
    if (error) throw toAppError(error, '사진을 지우지 못했어요. 잠시 후 다시 시도해 주세요.');
  }

  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw toAppError(error, '탈퇴를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.');

  // 서버의 계정은 이미 없으므로, 이 기기에 남은 세션만 정리합니다.
  await supabase.auth.signOut({ scope: 'local' });
}
