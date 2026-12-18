/**
 * 브랜드 마스코트 '책순이' - 볼터치가 있는 둥근 책 캐릭터.
 * mood: 'happy' | 'sleepy' | 'wow'
 */
export default function Mascot({ size = 72, mood = 'happy', className = '' }) {
  const eyes =
    mood === 'sleepy' ? (
      <>
        <path d="M24 34 q4 3 8 0" stroke="#1A2349" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M44 34 q4 3 8 0" stroke="#1A2349" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="28" cy="34" r="3.4" fill="#1A2349" />
        <circle cx="48" cy="34" r="3.4" fill="#1A2349" />
        <circle cx="29.2" cy="32.8" r="1.1" fill="#fff" />
        <circle cx="49.2" cy="32.8" r="1.1" fill="#fff" />
      </>
    );

  const mouth =
    mood === 'wow' ? (
      <ellipse cx="38" cy="43" rx="3" ry="3.6" fill="#1A2349" />
    ) : (
      <path d="M34 41 q4 4.5 8 0" stroke="#1A2349" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 76 76"
      className={className}
      role="img"
      aria-label="책 마스코트"
    >
      {/* 그림자 */}
      <ellipse cx="38" cy="70" rx="20" ry="3.5" fill="#1A2349" opacity="0.08" />
      {/* 책 표지 */}
      <rect x="10" y="8" width="56" height="58" rx="16" fill="#2F3C7E" />
      <rect x="14" y="10" width="50" height="54" rx="14" fill="#F2F4FB" />
      {/* 책등 */}
      <rect x="10" y="8" width="12" height="58" rx="6" fill="#4B5DB5" />
      {/* 책갈피 */}
      <path d="M54 8 v14 l-4 -3 l-4 3 v-14 z" fill="#FFB8C6" />
      {eyes}
      {mouth}
      {/* 볼터치 */}
      <ellipse cx="23" cy="42" rx="4" ry="2.6" fill="#FFB8C6" opacity="0.9" />
      <ellipse cx="53" cy="42" rx="4" ry="2.6" fill="#FFB8C6" opacity="0.9" />
    </svg>
  );
}
