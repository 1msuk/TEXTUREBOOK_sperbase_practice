const rtf = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/** "3분 전", "어제" 같은 상대 시간 */
export function timeAgo(iso) {
  const diffSec = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  for (const [unit, sec] of UNITS) {
    if (Math.abs(diffSec) >= sec) return rtf.format(Math.round(diffSec / sec), unit);
  }
  return '방금 전';
}
