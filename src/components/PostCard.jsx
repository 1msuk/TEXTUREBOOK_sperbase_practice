import { memo, useState } from 'react';
import { Avatar } from './Header';
import { HeartIcon, QuoteIcon, TrashIcon } from './Icons';

const rtf = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });

/** "3분 전", "어제" 같은 상대 시간 */
function timeAgo(iso) {
  const diffSec = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, sec] of units) {
    if (Math.abs(diffSec) >= sec) return rtf.format(Math.round(diffSec / sec), unit);
  }
  return '방금 전';
}

function PostCard({ post, liked, isOwner, canLike, onLike, onDelete, index = 0 }) {
  const [bump, setBump] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleLike = () => {
    if (!canLike) return;
    setBump(true);
    onLike(post.id);
  };

  return (
    <article
      className="card group p-6 transition hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      {/* 작성자 */}
      <header className="flex items-center gap-3">
        <Avatar name={post.nickname} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-navy-900">{post.nickname}</p>
          <p className="text-xs text-navy-300">{timeAgo(post.created_at)}</p>
        </div>
        {isOwner &&
          (confirming ? (
            <div className="flex items-center gap-1">
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setConfirming(false)}>
                취소
              </button>
              <button
                type="button"
                className="rounded-full bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95"
                onClick={() => onDelete(post.id)}
              >
                삭제
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label="글 삭제"
              className="rounded-full p-2 text-navy-300 opacity-0 transition hover:bg-navy-50 hover:text-rose-500 focus:opacity-100 group-hover:opacity-100"
              onClick={() => setConfirming(true)}
            >
              <TrashIcon />
            </button>
          ))}
      </header>

      {/* 구절 */}
      <blockquote className="relative mt-5 rounded-3xl bg-gradient-to-br from-navy-50 to-white px-6 py-5 ring-1 ring-inset ring-navy-100/70">
        <QuoteIcon className="absolute -top-3 left-5 h-7 w-7 text-navy-300" />
        <p className="whitespace-pre-wrap text-[17px] leading-[1.75] text-navy-900">{post.quote}</p>
      </blockquote>

      {/* 책 제목 + 감상 */}
      <div className="mt-4 space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1 text-xs font-semibold text-white">
          📖 {post.book_title}
        </span>
        {post.comment && <p className="text-[15px] leading-relaxed text-navy-600">{post.comment}</p>}
      </div>

      {/* 액션 */}
      <footer className="mt-4 flex items-center">
        <button
          type="button"
          onClick={handleLike}
          onAnimationEnd={() => setBump(false)}
          disabled={!canLike}
          title={canLike ? undefined : '로그인하면 좋아요를 누를 수 있어요'}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition active:scale-95 disabled:cursor-default ${
            liked ? 'bg-blush/30 text-rose-500' : 'text-navy-400 hover:bg-navy-50'
          }`}
        >
          <HeartIcon filled={liked} className={`h-5 w-5 ${bump ? 'animate-pop' : ''}`} />
          <span className="tabular-nums">{post.like_count}</span>
        </button>
      </footer>
    </article>
  );
}

export default memo(PostCard);
