import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';
import { MAX_IMAGES, compressImage, removeImages, uploadImages } from './imageService';

export const PAGE_SIZE = 12;
export const POST_LIMIT = 5; // 일반 회원 게시글 최대 개수 (DB 트리거와 동일)

/** 감정 표현 종류 (DB reactions.kind 체크 제약과 동일) */
export const REACTIONS = [
  { kind: 'like', emoji: '❤️', label: '좋아요', short: '좋아요' },
  { kind: 'moved', emoji: '✨', label: '감동이에요', short: '감동' },
  { kind: 'think', emoji: '🤔', label: '생각하게 돼요', short: '생각' },
  { kind: 'sad', emoji: '🥲', label: '아쉬워요', short: '아쉬워요' },
];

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
  const posts = data.map((p) => ({
    ...p,
    image_paths: p.image_paths ?? [],
    reaction_counts: p.reaction_counts ?? {},
    comment_count: p.comment_count ?? 0,
  }));
  return {
    posts: posts.slice(0, PAGE_SIZE),
    hasMore: posts.length > PAGE_SIZE,
  };
}

/** 현재 사용자가 주어진 게시글들에 남긴 감정 표현: { [postId]: ['like', 'sad'] } */
export async function fetchMyReactions(userId, postIds) {
  if (!userId || postIds.length === 0) return {};
  const { data, error } = await supabase
    .from('reactions')
    .select('post_id, kind')
    .eq('user_id', userId)
    .in('post_id', postIds);
  if (error) throw toAppError(error, '감정 표현 정보를 불러오지 못했어요.');
  const map = {};
  for (const { post_id: postId, kind } of data) (map[postId] ??= []).push(kind);
  return map;
}

/** 감정 표현 켜기/끄기. 켤 때 중복(23505)은 이미 켜진 것으로 보고 성공 처리(멱등성). */
export async function setReaction({ postId, userId, kind, on }) {
  if (on) {
    const { error } = await supabase.from('reactions').insert({ user_id: userId, post_id: postId, kind });
    if (error && error.code !== '23505') throw toAppError(error, '감정 표현을 남기지 못했어요.');
  } else {
    const { error } = await supabase.from('reactions').delete().match({ user_id: userId, post_id: postId, kind });
    if (error) throw toAppError(error, '감정 표현을 취소하지 못했어요.');
  }
}

/** 내가 쓴 게시글 수 (5개 제한 안내용. 실제 제한은 DB 트리거가 담당) */
export async function fetchMyPostCount(userId) {
  if (!userId) return 0;
  const { count, error } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) throw toAppError(error, '게시물 수를 확인하지 못했어요.');
  return count ?? 0;
}

/**
 * 게시글 작성.
 * 1) 사진 압축·업로드 → 2) 게시글 저장. 저장이 실패하면 올린 사진을 지웁니다.
 * user_id 는 클라이언트 입력이 아닌 세션에서 가져오고, RLS / 트리거가 한 번 더 검증합니다.
 */
export async function createPost({ bookTitle, quote, comment, files = [] }) {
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
  if (files.length > MAX_IMAGES) throw new AppError(`사진은 최대 ${MAX_IMAGES}장까지 올릴 수 있어요.`);

  let paths = [];
  if (files.length > 0) {
    const blobs = [];
    for (const f of files) blobs.push(await compressImage(f));
    paths = await uploadImages(user.id, blobs);
    payload.image_paths = paths;
  }

  const { error } = await supabase.from('posts').insert(payload);
  if (error) {
    await removeImages(paths);
    throw toAppError(error, '글을 올리지 못했어요.');
  }
}

/** 게시글 삭제 (본인 또는 관리자). 삭제 후 사진도 정리합니다. */
export async function deletePost(post) {
  const { data, error } = await supabase.from('posts').delete().eq('id', post.id).select('id');
  if (error) throw toAppError(error, '글을 삭제하지 못했어요.');
  // RLS 로 막히면 에러 없이 0건 삭제가 되므로 명시적으로 확인
  if (!data?.length) throw new AppError('이 글을 삭제할 권한이 없어요.');
  await removeImages(post.image_paths);
}
