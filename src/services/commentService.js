import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';

export const COMMENT_MAX = 300; // DB 체크 제약과 동일

export async function fetchComments(postId) {
  const { data, error } = await supabase
    .from('post_comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(200);
  if (error) throw toAppError(error, '댓글을 불러오지 못했어요.');
  return data;
}

export async function addComment({ postId, body }) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new AppError('로그인이 필요해요.');
  const text = body.trim();
  if (!text) throw new AppError('댓글 내용을 입력해 주세요.');
  if (text.length > COMMENT_MAX) throw new AppError(`댓글은 ${COMMENT_MAX}자까지 쓸 수 있어요.`);

  const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: user.id, body: text });
  if (error) throw toAppError(error, '댓글을 남기지 못했어요.');
}

export async function deleteComment(commentId) {
  const { data, error } = await supabase.from('comments').delete().eq('id', commentId).select('id');
  if (error) throw toAppError(error, '댓글을 삭제하지 못했어요.');
  if (!data?.length) throw new AppError('이 댓글을 삭제할 권한이 없어요.');
}
