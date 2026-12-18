/**
 * 브랜드 마스코트 '책순이' - 먹색 표지에 갈색 책갈피를 단 둥근 책 캐릭터.
 * 라이트/다크 어느 배경에서도 보이도록 고정 색을 사용합니다.
 * mood: 'happy' | 'sleepy' | 'wow'
 */
const INK = '#2C2C2C';

export default function Mascot({ size = 72, mood = 'happy', className = '' }) {
  const eyes =
    mood === 'sleepy' ? (
      <>
        <path d="M26 34 q4 3 8 0" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M44 34 q4 3 8 0" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="30" cy="34" r="3.2" fill={INK} />
        <circle cx="48" cy="34" r="3.2" fill={INK} />
        <circle cx="31.1" cy="32.9" r="1" fill="#fff" />
        <circle cx="49.1" cy="32.9" r="1" fill="#fff" />
      </>
    );

  const mouth =
    mood === 'wow' ? (
      <ellipse cx="39" cy="43" rx="2.8" ry="3.4" fill={INK} />
    ) : (
      <path d="M35 41 q4 4.5 8 0" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    );

  return (
    <svg width={size} height={size} viewBox="0 0 76 76" className={className} role="img" aria-label="책 마스코트">
      <ellipse cx="38" cy="70" rx="20" ry="3.5" fill={INK} opacity="0.08" />
      <rect x="10" y="8" width="56" height="58" rx="10" fill={INK} />
      <rect x="14" y="10" width="50" height="54" rx="8" fill="#FAF9F6" />
      <rect x="10" y="8" width="12" height="58" rx="5" fill="#4A4642" />
      <path d="M54 8 v14 l-4 -3 l-4 3 v-14 z" fill="#8B5A3C" />
      {eyes}
      {mouth}
      <ellipse cx="25" cy="42" rx="3.6" ry="2.3" fill="#E8B4A6" />
      <ellipse cx="53" cy="42" rx="3.6" ry="2.3" fill="#E8B4A6" />
    </svg>
  );
}
