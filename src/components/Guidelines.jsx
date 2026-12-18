import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './Icons';

/** 텍스처북 이용 부탁 문구. 사이트 규칙(게시물 5개, 사진 3장 등)이 바뀌면 함께 고쳐 주세요. */
const SECTIONS = [
  {
    title: '서로의 문장을 아껴 주세요',
    items: [
      '누군가 마음에 담아 온 한 문장이에요. 취향이 달라도 다정하게 말해 주세요.',
      '비방, 욕설, 차별하는 말은 이 서재에 어울리지 않아요.',
      '아쉬운 마음은 🥲 아쉬워요로, 길게 나누고 싶은 이야기는 댓글로 남겨 주세요.',
    ],
  },
  {
    title: '책 구절은 짧게, 출처는 정확히',
    items: [
      '구절은 마음에 남은 한두 문장 정도로 짧게 옮겨 주세요. 책의 긴 부분을 그대로 옮기면 저작권 문제가 생길 수 있어요.',
      '책 제목을 꼭 적어 주세요. 다른 독자가 그 책을 찾아갈 수 있도록요.',
      '결말이나 반전이 담긴 구절이면, 한 줄 감상에 "스포일러 있어요"라고 먼저 알려 주세요.',
    ],
  },
  {
    title: '사진은 책과 함께',
    items: [
      '책 표지, 밑줄 그은 페이지, 책 읽는 자리처럼 책과 어울리는 사진을 올려 주세요. (글 하나에 최대 3장)',
      '다른 사람의 얼굴이나 이름, 연락처, 주소가 보이는 사진은 올리지 말아 주세요.',
      '내가 찍지 않은 사진은 올리기 전에 한 번 더 생각해 주세요.',
    ],
  },
  {
    title: '함께 쓰는 작은 서재예요',
    items: [
      '한 사람이 올릴 수 있는 글은 5개까지예요. 정말 아끼는 문장을 골라 주세요. 지우면 다시 쓸 수 있어요.',
      '광고, 홍보, 같은 내용 반복 게시는 삼가 주세요.',
      '내 개인정보(전화번호, 주소 등)는 글과 댓글에 적지 않는 게 안전해요.',
    ],
  },
  {
    title: '관리자가 정리할 수 있어요',
    items: [
      '이 부탁에 어긋나는 글과 댓글은 관리자가 알림 없이 지울 수 있어요.',
      '불편한 글을 발견했거나 궁금한 점이 있으면 관리자에게 알려 주세요.',
    ],
  },
];

/** 이용 부탁 안내 창. #guide 주소로 들어오면 바로 열립니다. */
function GuidelinesModal({ onClose }) {
  const closeBtn = useRef(null);

  useEffect(() => {
    const prev = document.activeElement;
    closeBtn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden'; // 뒤 화면 스크롤 막기
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guidelines-title"
        className="card flex max-h-[88vh] w-full max-w-lg animate-rise flex-col rounded-b-none text-left text-ink sm:rounded-b-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-faint">A small request</p>
            <h2 id="guidelines-title" className="mt-1 font-serif text-2xl font-bold">
              텍스처북 이용 부탁
            </h2>
          </div>
          <button
            ref={closeBtn}
            type="button"
            className="btn-ghost h-9 w-9 shrink-0 p-0"
            onClick={onClose}
            aria-label="이용 부탁 닫기"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="overflow-y-auto px-6 py-5">
          <p className="font-serif text-[15px] leading-[1.85] text-muted">
            텍스처북은 책 속 한 문장을 나누는 작은 서재예요.
            <br />
            모두가 편하게 머물 수 있도록 몇 가지만 부탁드릴게요.
          </p>

          <ol className="mt-6 space-y-6">
            {SECTIONS.map((s, i) => (
              <li key={s.title}>
                <h3 className="flex items-baseline gap-2 font-serif text-[17px] font-bold">
                  <span className="text-sm tabular-nums text-accent">{String(i + 1).padStart(2, '0')}</span>
                  {s.title}
                </h3>
                <ul className="mt-2 space-y-1.5 border-l border-line pl-4">
                  {s.items.map((t) => (
                    <li key={t} className="text-[14px] leading-relaxed text-muted">
                      {t}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <p className="mt-8 border-t border-line pt-5 text-center font-serif text-[15px] text-ink">
            오늘도 좋은 문장과 만나길 바라요. 📖
          </p>
        </div>

        <footer className="border-t border-line px-6 py-4">
          <button type="button" className="btn-primary w-full" onClick={onClose}>
            알겠어요
          </button>
        </footer>
      </div>
    </div>
  );
}

/**
 * 누르면 이용 부탁 창을 여는 링크. 어디에 두어도 혼자 동작합니다.
 * autoOpen: 주소가 #guide 이면 처음부터 열기 (한 곳에만 지정)
 */
export default function GuidelinesLink({ className = '', children = '이용 부탁', autoOpen = false }) {
  const [open, setOpen] = useState(() => autoOpen && window.location.hash === '#guide');

  const close = useCallback(() => {
    setOpen(false);
    if (window.location.hash === '#guide') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && createPortal(<GuidelinesModal onClose={close} />, document.body)}
    </>
  );
}
