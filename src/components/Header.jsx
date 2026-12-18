import Mascot from './Mascot';
import { signOut } from '../services/authService';

/** 상단 고정 헤더 - iOS 내비게이션 바처럼 반투명 블러 */
export default function Header({ profile, isLoggedIn, onError }) {
  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (e) {
      onError?.(e.message);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-navy-900/5 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <Mascot size={34} />
          <span className="text-lg font-bold tracking-tight text-navy-900">Texturebook</span>
          <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-600">
            Lite
          </span>
        </div>

        {isLoggedIn && (
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full bg-navy-50 py-1 pl-1 pr-3 text-sm font-medium text-navy-700 sm:inline-flex">
              <Avatar name={profile?.nickname} size="sm" />
              {profile?.nickname ?? '독자'}
            </span>
            <button type="button" className="btn-ghost" onClick={handleSignOut}>
              로그아웃
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

/** 닉네임 첫 글자 기반 원형 아바타. 이름에 따라 남색 계열 톤을 고정적으로 선택 */
const TONES = ['bg-navy-200 text-navy-800', 'bg-navy-300 text-navy-900', 'bg-blush/70 text-navy-900', 'bg-navy-100 text-navy-700'];

export function Avatar({ name = '?', size = 'md' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const hash = [...(name || '')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = TONES[hash % TONES.length];
  const dim = size === 'sm' ? 'h-7 w-7 text-xs' : 'h-10 w-10 text-sm';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${dim} ${tone}`}>
      {initial}
    </span>
  );
}
