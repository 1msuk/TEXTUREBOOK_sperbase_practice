import { lazy, memo, Suspense, useState } from 'react';
import { AdminBadge, Avatar } from './Header';
import { ChatIcon, TrashIcon } from './Icons';
import { REACTIONS } from '../services/postService';
import { imageUrl } from '../services/imageService';
import { timeAgo } from '../lib/time';

const CommentSection = lazy(() => import('./CommentSection'));

const LONG_QUOTE = 220; // 이보다 길면 접어서 보여줌

function Photos({ paths, title }) {
  if (!paths?.length) return null;
  const [first, ...rest] = paths;
  return (
    <div className="overflow-hidden rounded-t-xl border-b border-line bg-subtle">
      <a href={imageUrl(first)} target="_blank" rel="noopener noreferrer">
        <img
          src={imageUrl(first)}
          alt={`${title} 사진 1`}
          loading="lazy"
          decoding="async"
          className="max-h-[420px] w-full object-cover"
        />
      </a>
      {rest.length > 0 && (
        <div className={`grid gap-px border-t border-line ${rest.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {rest.map((p, i) => (
            <a key={p} href={imageUrl(p)} target="_blank" rel="noopener noreferrer">
              <img
                src={imageUrl(p)}
                alt={`${title} 사진 ${i + 2}`}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** 북카드: 사진 · 책 제목(명조) · 구절(명조) · 감상(고딕) · 감정 표현 · 댓글 */
function PostCard({ post, myKinds, userId, isAdmin, onReact, onDelete, onCommentCountChange }) {
  const [confirming, setConfirming] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [popKind, setPopKind] = useState(null);

  const canReact = Boolean(userId);
  const canDelete = post.user_id === userId || isAdmin;
  const isLong = post.quote.length > LONG_QUOTE;

  const react = (kind) => {
    if (!canReact) return;
    setPopKind(kind);
    onReact(post.id, kind);
  };

  return (
    <article className="card group transition-shadow duration-300 hover:shadow-lift">
      <Photos paths={post.image_paths} title={post.book_title} />

      <div className="px-6 pb-5 pt-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-faint">Book</p>
        <h3 className="mt-1 break-words font-serif text-lg font-bold leading-snug">{post.book_title}</h3>

        <blockquote className="mt-4 border-l-2 border-accent/60 pl-4">
          <p
            className={`whitespace-pre-wrap break-words font-serif text-[16px] leading-[1.85] ${
              isLong && !expanded ? 'line-clamp-[8]' : ''
            }`}
          >
            {post.quote}
          </p>
          {isLong && (
            <button
              type="button"
              className="mt-1 text-xs font-medium text-faint underline-offset-2 hover:text-ink hover:underline"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? '접기' : '더 읽기'}
            </button>
          )}
        </blockquote>

        {post.comment && <p className="mt-4 break-words text-[14px] leading-relaxed text-muted">{post.comment}</p>}

        {/* 감정 표현 */}
        <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label="감정 표현">
          {REACTIONS.map(({ kind, emoji, label, short }) => {
            const on = myKinds.includes(kind);
            const count = post.reaction_counts?.[kind] ?? 0;
            return (
              <button
                key={kind}
                type="button"
                className={`chip ${on ? 'chip-on' : ''}`}
                onClick={() => react(kind)}
                disabled={!canReact}
                aria-pressed={on}
                title={canReact ? label : '로그인하면 감정을 남길 수 있어요'}
              >
                <span
                  className={popKind === kind ? 'inline-block animate-pop' : 'inline-block'}
                  onAnimationEnd={() => setPopKind(null)}
                >
                  {emoji}
                </span>
                <span>{short}</span>
                {count > 0 && <span className="tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <footer className="flex items-center gap-2 border-t border-line px-6 py-3">
        <Avatar name={post.nickname} size="sm" />
        <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs">
          <span className="truncate font-medium text-ink">{post.nickname}</span>
          {post.author_is_admin && <AdminBadge />}
          <span className="shrink-0 text-faint">{timeAgo(post.created_at)}</span>
        </div>

        <button
          type="button"
          className={`chip ${showComments ? 'border-ink/40 text-ink' : ''}`}
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
        >
          <ChatIcon className="h-3.5 w-3.5" />
          <span className="tabular-nums">{post.comment_count ?? 0}</span>
        </button>

        {canDelete &&
          (confirming ? (
            <span className="flex items-center gap-1">
              <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setConfirming(false)}>
                취소
              </button>
              <button
                type="button"
                className="rounded-full bg-danger px-2.5 py-1 text-xs font-semibold text-white transition active:scale-95"
                onClick={() => onDelete(post.id)}
              >
                삭제
              </button>
            </span>
          ) : (
            <button
              type="button"
              aria-label={post.user_id === userId ? '글 삭제' : '관리자 권한으로 글 삭제'}
              title={post.user_id === userId ? '삭제' : '관리자 삭제'}
              className="rounded-full p-1.5 text-faint transition hover:bg-subtle hover:text-danger sm:opacity-0 sm:focus:opacity-100 sm:group-hover:opacity-100"
              onClick={() => setConfirming(true)}
            >
              <TrashIcon />
            </button>
          ))}
      </footer>

      {showComments && (
        <Suspense fallback={<p className="border-t border-line px-6 py-4 text-xs text-faint">불러오는 중…</p>}>
          <CommentSection
            postId={post.id}
            userId={userId}
            isAdmin={isAdmin}
            onCountChange={onCommentCountChange}
          />
        </Suspense>
      )}
    </article>
  );
}

export default memo(PostCard);
