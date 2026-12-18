import Mascot from './Mascot';
import PostCard from './PostCard';
import { RefreshIcon } from './Icons';

const NONE = [];

function SkeletonCard({ tall }) {
  return (
    <div className="card mb-5 animate-pulse break-inside-avoid p-6">
      <div className={`rounded-md bg-subtle ${tall ? 'h-40' : 'h-24'}`} />
      <div className="mt-5 h-4 w-2/3 rounded bg-subtle" />
      <div className="mt-3 h-3 w-1/3 rounded bg-subtle" />
    </div>
  );
}

/** 피드 목록 (서재형 메이슨리 카드 그리드): 로딩 스켈레톤 / 빈 상태 / 에러 / 더 보기 */
export default function Feed({ feed, userId, isAdmin = false }) {
  const {
    posts,
    myReactions,
    hasMore,
    loading,
    error,
    setError,
    refresh,
    loadMore,
    toggleReaction,
    removePost,
    adjustCommentCount,
  } = feed;
  const initialLoading = loading && posts.length === 0;

  return (
    <section>
      <div className="mb-6 flex items-end justify-between border-b border-line pb-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-faint">Today&apos;s Library</p>
          <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight">오늘의 구절</h2>
        </div>
        <button type="button" className="btn-ghost" onClick={refresh} disabled={loading}>
          <RefreshIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          새로고침
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between rounded-lg border border-danger/30 bg-danger/5 px-5 py-3 text-sm text-danger"
        >
          <span>{error}</span>
          <button type="button" className="font-semibold" onClick={() => setError(null)}>
            닫기
          </button>
        </div>
      )}

      {initialLoading && (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {[true, false, false, true, false, true].map((tall, i) => (
            <SkeletonCard key={i} tall={tall} />
          ))}
        </div>
      )}

      {!initialLoading && posts.length === 0 && !error && (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <Mascot size={84} mood="sleepy" className="animate-floaty" />
          <p className="mt-5 font-serif text-lg font-semibold">아직 서재가 조용하네요</p>
          <p className="mt-1 text-sm text-muted">첫 번째 구절의 주인공이 되어 주세요.</p>
        </div>
      )}

      {posts.length > 0 && (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {posts.map((post, i) => (
            <div
              key={post.id}
              className="mb-5 animate-rise break-inside-avoid"
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            >
              <PostCard
                post={post}
                myKinds={myReactions[post.id] ?? NONE}
                userId={userId}
                isAdmin={isAdmin}
                onReact={toggleReaction}
                onDelete={removePost}
                onCommentCountChange={adjustCommentCount}
              />
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <button type="button" className="btn-ghost border border-line px-6" onClick={loadMore} disabled={loading}>
            {loading ? '불러오는 중…' : '더 보기'}
          </button>
        </div>
      )}
    </section>
  );
}
