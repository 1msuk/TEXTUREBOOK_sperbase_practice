import { useCallback, useEffect, useState } from 'react';
import { deletePost, fetchFeed, fetchMyLikes, setLike } from '../services/postService';

/**
 * 피드 상태 관리 훅.
 * - 페이지 단위 로딩 / 새로고침
 * - 좋아요 낙관적 업데이트(Optimistic UI) + 실패 시 롤백
 * - 게시글별 in-flight 잠금으로 연타 방지
 */
export function useFeed(userId) {
  const [posts, setPosts] = useState([]);
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(() => new Set());

  const load = useCallback(
    async (targetPage) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchFeed(targetPage);
        const mine = await fetchMyLikes(userId, result.posts.map((p) => p.id));
        setPosts((prev) => (targetPage === 0 ? result.posts : [...prev, ...result.posts]));
        setLikedIds((prev) => (targetPage === 0 ? mine : new Set([...prev, ...mine])));
        setHasMore(result.hasMore);
        setPage(targetPage);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    load(0);
  }, [load]);

  const refresh = useCallback(() => load(0), [load]);
  const loadMore = useCallback(() => load(page + 1), [load, page]);

  const toggleLike = useCallback(
    async (postId) => {
      if (!userId || pending.has(postId)) return;
      const nextLiked = !likedIds.has(postId);
      const delta = nextLiked ? 1 : -1;

      const applyOptimistic = (liked, d) => {
        setLikedIds((prev) => {
          const next = new Set(prev);
          liked ? next.add(postId) : next.delete(postId);
          return next;
        });
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, like_count: p.like_count + d } : p)),
        );
      };

      setPending((prev) => new Set(prev).add(postId));
      applyOptimistic(nextLiked, delta);
      try {
        await setLike({ postId, userId, liked: nextLiked });
      } catch (e) {
        applyOptimistic(!nextLiked, -delta); // 롤백
        setError(e.message);
      } finally {
        setPending((prev) => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
      }
    },
    [userId, likedIds, pending],
  );

  const removePost = useCallback(async (postId) => {
    try {
      await deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  return { posts, likedIds, hasMore, loading, error, setError, refresh, loadMore, toggleLike, removePost };
}
