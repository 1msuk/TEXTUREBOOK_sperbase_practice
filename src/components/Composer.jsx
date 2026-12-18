import { useEffect, useRef, useState } from 'react';
import { POST_LIMIT, createPost, fetchMyPostCount } from '../services/postService';
import { MAX_IMAGES } from '../services/imageService';
import { AdminBadge, Avatar } from './Header';
import { CloseIcon, ImageIcon, PenIcon } from './Icons';

const LIMITS = { bookTitle: 100, quote: 1000, comment: 500 };
const EMPTY = { bookTitle: '', quote: '', comment: '' };

/** 새 구절 작성 카드 (사진 최대 3장, 일반 회원 게시글 최대 5개) */
export default function Composer({ userId, nickname, isAdmin, feedVersion, onPosted }) {
  const [form, setForm] = useState(EMPTY);
  const [photos, setPhotos] = useState([]); // [{ file, url }]
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [myCount, setMyCount] = useState(null);
  const fileInput = useRef(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  // 내 게시글 수 (작성/삭제 때마다 다시 셈)
  useEffect(() => {
    let active = true;
    fetchMyPostCount(userId)
      .then((n) => active && setMyCount(n))
      .catch(() => active && setMyCount(null));
    return () => {
      active = false;
    };
  }, [userId, feedVersion]);

  // 미리보기 URL 메모리 정리
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const limitReached = !isAdmin && myCount !== null && myCount >= POST_LIMIT;
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value.slice(0, LIMITS[key]) }));
  const canSubmit = form.bookTitle.trim() && form.quote.trim() && !submitting && !limitReached;

  const addPhotos = (e) => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게
    const images = picked.filter((f) => f.type.startsWith('image/'));
    if (images.length < picked.length) setError('사진 파일만 첨부할 수 있어요.');
    const room = MAX_IMAGES - photos.length;
    if (images.length > room) setError(`사진은 최대 ${MAX_IMAGES}장까지 첨부할 수 있어요.`);
    const next = images.slice(0, Math.max(0, room)).map((file) => ({ file, url: URL.createObjectURL(file) }));
    if (next.length) setPhotos((prev) => [...prev, ...next]);
  };

  const removePhoto = (idx) => {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await createPost({ ...form, files: photos.map((p) => p.file) });
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
      setForm(EMPTY);
      onPosted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card animate-rise p-6">
      <div className="mb-4 flex items-center gap-2 text-sm text-muted">
        <Avatar name={nickname} size="sm" />
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium text-ink">{nickname ?? '독자'}</span>
          {isAdmin && <AdminBadge />}
          <span className="hidden sm:inline">님, 오늘은 어떤 문장을 만났나요?</span>
        </span>
        <span className="ml-auto shrink-0 text-xs tabular-nums text-faint">
          {isAdmin ? '게시물 제한 없음' : myCount !== null ? `내 게시물 ${myCount} / ${POST_LIMIT}` : ''}
        </span>
      </div>

      {limitReached ? (
        <p className="rounded-lg bg-subtle px-4 py-6 text-center text-sm leading-relaxed text-muted">
          게시물은 계정당 최대 {POST_LIMIT}개까지 올릴 수 있어요.
          <br />
          기존 글을 지우면 다시 쓸 수 있어요.
        </p>
      ) : (
        <>
          <div className="space-y-3">
            <input
              className="input font-serif font-semibold"
              placeholder="책 제목"
              value={form.bookTitle}
              onChange={update('bookTitle')}
            />
            <textarea
              className="input min-h-[120px] resize-none font-serif leading-[1.85]"
              placeholder="마음에 남은 한 문장을 옮겨 적어 주세요"
              value={form.quote}
              onChange={update('quote')}
            />
            <input
              className="input py-2.5 text-sm"
              placeholder="한 줄 감상 (선택)"
              value={form.comment}
              onChange={update('comment')}
            />
          </div>

          {photos.length > 0 && (
            <ul className="mt-3 flex gap-2">
              {photos.map((p, i) => (
                <li key={p.url} className="relative">
                  <img src={p.url} alt={`첨부 사진 ${i + 1}`} className="h-20 w-20 rounded-lg border border-line object-cover" />
                  <button
                    type="button"
                    aria-label={`사진 ${i + 1} 빼기`}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-ink p-1 text-paper shadow"
                    onClick={() => removePhoto(i)}
                    disabled={submitting}
                  >
                    <CloseIcon className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-danger/30 bg-danger/5 px-4 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      {!limitReached && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              className="hidden"
              onChange={addPhotos}
            />
            <button
              type="button"
              className="btn-ghost border border-line px-3 py-1.5 text-xs"
              onClick={() => fileInput.current?.click()}
              disabled={submitting || photos.length >= MAX_IMAGES}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              사진 {photos.length}/{MAX_IMAGES}
            </button>
            <span className="text-xs tabular-nums text-faint">
              {form.quote.length} / {LIMITS.quote}
            </span>
          </div>
          <button type="submit" className="btn-primary" disabled={!canSubmit}>
            <PenIcon />
            {submitting ? (photos.length ? '사진 올리는 중…' : '올리는 중…') : '구절 남기기'}
          </button>
        </div>
      )}
    </form>
  );
}
