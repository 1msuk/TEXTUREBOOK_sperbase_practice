import { useCallback, useEffect, useState } from 'react';
import { AdminBadge } from './Header';
import { CloseIcon } from './Icons';
import { timeAgo } from '../lib/time';
import { COMMENT_MAX, addComment, deleteComment, fetchComments } from '../services/commentService';

/** 게시글 아래 댓글 목록 + 입력창. 펼칠 때 처음 불러옵니다. */
export default function CommentSection({ postId, userId, isAdmin, onCountChange }) {
  const [comments, setComments] = useState(null); // null = 아직 불러오는 중
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setComments(await fetchComments(postId));
    } catch (e) {
      setError(e.message);
      setComments((c) => c ?? []);
    }
  }, [postId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await addComment({ postId, body: text });
      setText('');
      onCountChange?.(postId, 1);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    setError(null);
    try {
      await deleteComment(id);
      setComments((list) => list.filter((c) => c.id !== id));
      onCountChange?.(postId, -1);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="border-t border-line bg-subtle/40 px-6 py-4">
      {comments === null ? (
        <p className="text-xs text-faint">댓글을 불러오는 중…</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-faint">첫 댓글을 남겨 보세요.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="group/c text-[13px] leading-relaxed">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-ink">{c.nickname}</span>
                {c.author_is_admin && <AdminBadge />}
                <span className="text-faint">{timeAgo(c.created_at)}</span>
                {(c.user_id === userId || isAdmin) && (
                  <button
                    type="button"
                    aria-label="댓글 삭제"
                    className="ml-auto rounded-full p-1 text-faint transition hover:text-danger sm:opacity-0 sm:focus:opacity-100 sm:group-hover/c:opacity-100"
                    onClick={() => remove(c.id)}
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-muted">{c.body}</p>
            </li>
          ))}
        </ul>
      )}

      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}

      {userId ? (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input
            className="input py-2 text-[13px]"
            placeholder="댓글 달기"
            value={text}
            maxLength={COMMENT_MAX}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="btn-primary shrink-0 px-4 py-2 text-xs" disabled={busy || !text.trim()}>
            {busy ? '…' : '등록'}
          </button>
        </form>
      ) : (
        <p className="mt-3 text-xs text-faint">로그인하면 댓글을 남길 수 있어요.</p>
      )}
    </div>
  );
}
