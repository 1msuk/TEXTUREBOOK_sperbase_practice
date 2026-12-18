import { useState } from 'react';
import { createPost } from '../services/postService';
import { Avatar } from './Header';
import { SparkleIcon } from './Icons';

const LIMITS = { bookTitle: 100, quote: 1000, comment: 500 };
const EMPTY = { bookTitle: '', quote: '', comment: '' };

/** 새 구절 작성 카드 */
export default function Composer({ nickname, onPosted }) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value.slice(0, LIMITS[key]) }));
  const canSubmit = form.bookTitle.trim() && form.quote.trim() && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await createPost(form);
      setForm(EMPTY);
      onPosted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card animate-rise p-5">
      <div className="flex items-start gap-3">
        <Avatar name={nickname} />
        <div className="flex-1 space-y-2.5">
          <input
            className="input py-2.5 font-semibold"
            placeholder="어떤 책을 읽고 있나요?"
            value={form.bookTitle}
            onChange={update('bookTitle')}
          />
          <textarea
            className="input min-h-[96px] resize-none leading-relaxed"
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
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between pl-[52px]">
        <span className="text-xs tabular-nums text-navy-300">
          {form.quote.length} / {LIMITS.quote}
        </span>
        <button type="submit" className="btn-primary" disabled={!canSubmit}>
          <SparkleIcon />
          {submitting ? '올리는 중…' : '구절 남기기'}
        </button>
      </div>
    </form>
  );
}
