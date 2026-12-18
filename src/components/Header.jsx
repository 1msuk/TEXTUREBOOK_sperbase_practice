import AccountSettings from './AccountSettings';
import Mascot from './Mascot';
import { MoonIcon, SunIcon } from './Icons';
import { signOut } from '../services/authService';

/** 상단 고정 헤더 */
export default function Header({ user = null, profile, isLoggedIn, isAdmin = false, theme, onToggleTheme, onError }) {
  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (e) {
      onError?.(e.message);
    }
  };

  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <Mascot size={30} />
          <span className="font-serif text-lg font-bold tracking-tight">Texturebook</span>
          <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-faint">
            Lite
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {isLoggedIn && (
            <span className="mr-1 hidden items-center gap-2 text-sm text-muted sm:inline-flex">
              <Avatar name={profile?.nickname} size="sm" />
              {profile?.nickname ?? '독자'}
              {isAdmin && <AdminBadge />}
            </span>
          )}
          <button
            type="button"
            className="btn-ghost h-9 w-9 p-0"
            onClick={onToggleTheme}
            aria-label={isDark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기'}
            title={isDark ? '라이트 모드' : '다크 모드'}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
          {/* 탈퇴 완료 안내를 위해 로그아웃 후에도 마운트 유지 (버튼은 로그인 시에만 표시) */}
          <AccountSettings user={user} className="btn-ghost" />
          {isLoggedIn && (
            <button type="button" className="btn-ghost" onClick={handleSignOut}>
              로그아웃
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function AdminBadge() {
  return (
    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">관리자</span>
  );
}

/** 닉네임 첫 글자 기반 원형 아바타. 이름에 따라 차분한 톤을 고정적으로 선택 */
const TONES = [
  'bg-ink text-paper',
  'bg-accent/80 text-paper',
  'bg-subtle text-ink border border-line',
  'bg-muted text-paper',
];

export function Avatar({ name = '?', size = 'md' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const hash = [...(name || '')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = TONES[hash % TONES.length];
  const dim = size === 'sm' ? 'h-6 w-6 text-[11px]' : 'h-9 w-9 text-sm';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dim} ${tone}`}>
      {initial}
    </span>
  );
}
