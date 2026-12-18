import Mascot from './Mascot';
import PostCard from './PostCard';
import { RefreshIcon } from './Icons';

function SkeletonCard() {
  return (
    <div className="card animate-pulse p-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-navy-100" />
        <div className="space-y-2">
          <div className="h-3 w-24 rounded-full bg-navy-100" />
          <div className="h-2.5 w-14 rounded-full bg-navy-50" />
        </div>
      </div>
      <div className="mt-5 h-24 rounded-3xl bg-navy-50" />
      <div className="mt-4 h-6 w-32 rounded-full bg-navy-100" />
    </div>
  );
}

/** 피드 목록: 로딩 스켈레톤 / 빈 상태 / 에러 / 더 보기 */
export default function Feed({ feed, userId }) {
  const { posts, likedIds, hasMore, loading, error, setError, refresh, loadMore, toggleLike, removePost } = feed;
  const initialLoading = loading && posts.length === 0;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xl font-bold tracking-tight text-navy-900">오늘의 구절</h2>
        <button type="button" className="btn-ghost" onClick={refresh} disabled={loading}>
          <RefreshIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          새로고침
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between rounded-3xl bg-rose-50 px-5 py-3 text-sm text-rose-600">
          <span>{error}</span>
          <button type="button" className="font-semibold" onClick={() => setError(null)}>
            닫기
          </button>
        </div>
      )}

      {initialLoading && [0, 1, 2].map((i) => <SkeletonCard key={i} />)}

      {!initialLoading && posts.length === 0 && !error && (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <Mascot size={88} mood="sleepy" className="animate-floaty" />
          <p className="mt-4 text-lg font-semibold text-navy-800">아직 조용하네요</p>
          <p className="mt-1 text-sm text-navy-400">첫 번째 구절의 주인공이 되어 주세요!</p>
        </div>
      )}

      {posts.map((post, i) => (
        <div key={post.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
          <PostCard
            post={post}
            index={i}
            liked={likedIds.has(post.id)}
            isOwner={post.user_id === userId}
            canLike={Boolean(userId)}
            onLike={toggleLike}
            onDelete={removePost}
          />
        </div>
      ))}

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button type="button" className="btn-ghost bg-white/70 px-6 shadow-soft" onClick={loadMore} disabled={loading}>
            {loading ? '불러오는 중…' : '더 보기'}
          </button>
        </div>
      )}
    </section>
  );
}
