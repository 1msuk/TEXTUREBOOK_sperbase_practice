import { useCallback, useEffect, useRef, useState } from 'react';
import { deletePost, fetchFeed, fetchMyReactions, setReaction } from '../services/postService';

/**
 * 피드 상태 관리 훅.
 * - 페이지 단위 로딩 / 새로고침
 * - 감정 표현 낙관적 업데이트(Optimistic UI) + 실패 시 롤백
 * - (게시글, 감정) 단위 in-flight 잠금으로 연타 방지
 * - 게시글 수 변화(작성/삭제)를 version 으로 알려 작성창의 'n/5' 를 갱신
 */
export function useFeed(userId) {
  const [posts, setPosts] = useState([]);
  const [myReactions, setMyReactions] = useState({}); // { [postId]: ['like', ...] }
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const pending = useRef(new Set());
  const requestId = useRef(0);

  const load = useCallback(
    async (targetPage) => {
      const myRequest = ++requestId.current; // 늦게 도착한 이전 응답이 최신 화면을 덮어쓰지 않도록
      setLoading(true);
      setError(null);
      try {
        const result = await fetchFeed(targetPage);
        const mine = await fetchMyReactions(userId, result.posts.map((p) => p.id));
        if (myRequest !== requestId.current) return;
        setPosts((prev) => {
          if (targetPage === 0) return result.posts;
          const seen = new Set(prev.map((p) => p.id)); // 페이지 사이에 새 글이 생겨 밀린 중복 제거
          return [...prev, ...result.posts.filter((p) => !seen.has(p.id))];
        });
        setMyReactions((prev) => (targetPage === 0 ? mine : { ...prev, ...mine }));
        setHasMore(result.hasMore);
        setPage(targetPage);
      } catch (e) {
        if (myRequest === requestId.current) setError(e.message);
      } finally {
        if (myRequest === requestId.current) setLoading(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    load(0);
  }, [load]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
    return load(0);
  }, [load]);
  const loadMore = useCallback(() => load(page + 1), [load, page]);

  const toggleReaction = useCallback(
    async (postId, kind) => {
      const key = `${postId}:${kind}`;
      if (!userId || pending.current.has(key)) return;
      const on = !(myReactions[postId] ?? []).includes(kind);

      const apply = (nextOn) => {
        const d = nextOn ? 1 : -1;
        setMyReactions((prev) => {
          const cur = new Set(prev[postId] ?? []);
          nextOn ? cur.add(kind) : cur.delete(kind);
          return { ...prev, [postId]: [...cur] };
        });
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  reaction_counts: {
                    ...p.reaction_counts,
                    [kind]: Math.max(0, (p.reaction_counts?.[kind] ?? 0) + d),
                  },
                }
              : p,
          ),
        );
      };

      pending.current.add(key);
      apply(on);
      try {
        await setReaction({ postId, userId, kind, on });
      } catch (e) {
        apply(!on); // 롤백
        setError(e.message);
      } finally {
        pending.current.delete(key);
      }
    },
    [userId, myReactions],
  );

  const removePost = useCallback(
    async (postId) => {
      const target = posts.find((p) => p.id === postId);
      if (!target) return;
      try {
        await deletePost(target);
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setVersion((v) => v + 1);
      } catch (e) {
        setError(e.message);
      }
    },
    [posts],
  );

  const adjustCommentCount = useCallback((postId, delta) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comment_count: Math.max(0, (p.comment_count ?? 0) + delta) } : p)),
    );
  }, []);

  return {
    posts,
    myReactions,
    hasMore,
    loading,
    error,
    version,
    setError,
    refresh,
    loadMore,
    toggleReaction,
    removePost,
    adjustCommentCount,
  };
}
