import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './Icons';
import { deleteMyAccount, exportMyData } from '../services/accountService';

const CONFIRM_PHRASE = '탈퇴합니다';

/** 내 계정 창: 내 데이터 내려받기 + 회원 탈퇴 */
function AccountModal({ user, onClose }) {
  const closeBtn = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState(null);
  const [password, setPassword] = useState('');
  const [phrase, setPhrase] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  // 탈퇴 진행 중에는 창을 닫지 못하게 함 (중간 상태 방지)
  const safeClose = useCallback(() => {
    if (!deleting) onClose();
  }, [deleting, onClose]);

  useEffect(() => {
    const prev = document.activeElement;
    closeBtn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && safeClose();
    window.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [safeClose]);

  const handleExport = async () => {
    setExporting(true);
    setExportMsg(null);
    try {
      const c = await exportMyData(user);
      setExportMsg(`내려받았어요. (글 ${c.posts}개 · 댓글 ${c.comments}개 · 사진 ${c.images}장)`);
    } catch (e) {
      setExportMsg(e.message);
    } finally {
      setExporting(false);
    }
  };

  const canDelete = password.length > 0 && phrase.trim() === CONFIRM_PHRASE && !deleting;

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!canDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteMyAccount({ user, password });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
      setPassword('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={safeClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
        className="card flex max-h-[88vh] w-full max-w-lg animate-rise flex-col rounded-b-none text-left text-ink sm:rounded-b-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-faint">My account</p>
            <h2 id="account-title" className="mt-1 font-serif text-2xl font-bold">
              {done ? '탈퇴가 완료됐어요' : '내 계정'}
            </h2>
          </div>
          <button
            ref={closeBtn}
            type="button"
            className="btn-ghost h-9 w-9 shrink-0 p-0"
            onClick={safeClose}
            disabled={deleting}
            aria-label="내 계정 닫기"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        {done ? (
          <div className="px-6 py-6">
            <p className="font-serif text-[15px] leading-[1.85] text-muted">
              계정과 프로필, 감정 표현, 사진을 지웠어요. 남은 글과 댓글은 '탈퇴한 독자'로 표시돼요.
              <br />
              그동안 좋은 문장을 나눠 주셔서 고마워요.
            </p>
            <button type="button" className="btn-primary mt-6 w-full" onClick={onClose}>
              확인
            </button>
          </div>
        ) : (
          <div className="space-y-8 overflow-y-auto px-6 py-6">
            <p className="text-sm text-muted">
              로그인 계정 <span className="font-medium text-ink">{user.email}</span>
            </p>

            {/* 1. 내 데이터 내려받기 */}
            <section>
              <h3 className="font-serif text-[17px] font-bold">내 데이터 내려받기</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                내 프로필, 글, 댓글, 감정 표현, 사진 목록을 JSON 파일로 저장해요. 탈퇴하기 전에 받아 두세요.
              </p>
              <button type="button" className="btn-ghost mt-3 border border-line" onClick={handleExport} disabled={exporting}>
                {exporting ? '준비하는 중…' : '내려받기'}
              </button>
              {exportMsg && (
                <p role="status" className="mt-2 text-sm text-muted">
                  {exportMsg}
                </p>
              )}
            </section>

            {/* 2. 회원 탈퇴 */}
            <section className="rounded-lg border border-rose-300/70 p-4 dark:border-rose-400/40">
              <h3 className="font-serif text-[17px] font-bold text-rose-600 dark:text-rose-400">회원 탈퇴</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-muted">
                <li>계정, 프로필, 감정 표현, 올린 사진은 모두 지워져요.</li>
                <li>
                  쓴 글과 댓글은 <b className="font-medium text-ink">'탈퇴한 독자'</b>로 남아요. 남기고 싶지 않은 글·댓글은
                  탈퇴 전에 직접 지워 주세요.
                </li>
                <li>탈퇴하면 남은 글도 직접 지울 수 없고, 지운 정보는 되돌릴 수 없어요.</li>
              </ul>

              <form onSubmit={handleDelete} className="mt-4 space-y-2.5" noValidate>
                <input
                  className="input"
                  type="password"
                  placeholder="비밀번호 다시 입력"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={deleting}
                />
                <input
                  className="input"
                  placeholder={`확인을 위해 '${CONFIRM_PHRASE}'를 입력해 주세요`}
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  disabled={deleting}
                />
                {error && (
                  <p role="alert" className="rounded-lg bg-rose-500/10 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!canDelete}
                >
                  {deleting ? '지우는 중… 창을 닫지 말아 주세요' : '탈퇴하기'}
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 헤더의 '내 계정' 버튼 + 창.
 * 탈퇴 직후 로그아웃되어도 완료 안내를 보여줄 수 있도록, 버튼만 숨기고 컴포넌트는 계속 살려 둡니다.
 */
export default function AccountSettings({ user, className = '' }) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState(null); // 탈퇴 후 user 가 null 이 되어도 창 유지

  const openModal = () => {
    setSnapshot(user);
    setOpen(true);
  };
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      {user && (
        <button type="button" className={className} onClick={openModal}>
          내 계정
        </button>
      )}
      {open && snapshot && createPortal(<AccountModal user={snapshot} onClose={close} />, document.body)}
    </>
  );
}
