import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';

export const PAGE_SIZE = 10;

/**
 * 최신순 피드 조회 (offset 페이지네이션).
 * PAGE_SIZE + 1 개를 요청해 다음 페이지 존재 여부를 추가 COUNT 쿼리 없이 판단합니다.
 */
export async function fetchFeed(page = 0) {
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE; // inclusive → PAGE_SIZE + 1 개

  const { data, error } = await supabase
    .from('feed_posts')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false }) // 동일 시각 정렬 안정성
    .range(from, to);

  if (error) throw toAppError(error, '피드를 불러오지 못했어요.');
  return {
    posts: data.slice(0, PAGE_SIZE),
    hasMore: data.length > PAGE_SIZE,
  };
}

/** 현재 사용자가 주어진 게시글 중 어떤 글에 좋아요를 눌렀는지 Set 으로 반환 */
export async function fetchMyLikes(userId, postIds) {
  if (!userId || postIds.length === 0) return new Set();
  const { data, error } = await supabase
    .from('likes')
    .select('post_id')
    .eq('user_id', userId)
    .in('post_id', postIds);
  if (error) throw toAppError(error, '좋아요 정보를 불러오지 못했어요.');
  return new Set(data.map((row) => row.post_id));
}

/** 게시글 작성. user_id 는 클라이언트 입력이 아닌 세션에서 가져오고, RLS 가 한 번 더 검증합니다. */
export async function createPost({ bookTitle, quote, comment }) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new AppError('로그인이 필요해요.');

  const payload = {
    user_id: user.id,
    book_title: bookTitle.trim(),
    quote: quote.trim(),
    comment: comment.trim() || null,
  };
  if (!payload.book_title || !payload.quote) {
    throw new AppError('책 제목과 구절을 입력해 주세요.');
  }

  const { error } = await supabase.from('posts').insert(payload);
  if (error) throw toAppError(error, '글을 올리지 못했어요.');
}

export async function deletePost(postId) {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw toAppError(error, '글을 삭제하지 못했어요.');
}

/**
 * 좋아요 토글.
 * 현재 상태(isLiked)를 기준으로 insert / delete 를 결정하고,
 * insert 시 복합 PK 충돌(23505)은 '이미 좋아요됨'으로 간주해 성공 처리합니다(멱등성).
 */
export async function setLike({ postId, userId, liked }) {
  if (liked) {
    const { error } = await supabase
      .from('likes')
      .insert({ user_id: userId, post_id: postId });
    if (error && error.code !== '23505') throw toAppError(error, '좋아요에 실패했어요.');
  } else {
    const { error } = await supabase
      .from('likes')
      .delete()
      .match({ user_id: userId, post_id: postId });
    if (error) throw toAppError(error, '좋아요 취소에 실패했어요.');
  }
}
