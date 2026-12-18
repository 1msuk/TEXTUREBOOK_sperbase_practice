import { useEffect } from 'react';
import AuthCard from './components/AuthCard';
import Composer from './components/Composer';
import Feed from './components/Feed';
import GuidelinesLink from './components/Guidelines';
import Header from './components/Header';
import { useAuth } from './hooks/useAuth';
import { useFeed } from './hooks/useFeed';
import { useTheme } from './hooks/useTheme';
import { hideSplash } from './lib/splash';

export default function App() {
  const { user, profile, isAdmin, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const feed = useFeed(user?.id ?? null);

  // 세션 확인이 끝나면 index.html 의 스플래시(로딩 창)를 걷어냅니다.
  useEffect(() => {
    if (!loading) hideSplash();
  }, [loading]);

  if (loading) return null; // 스플래시가 화면을 덮고 있음

  return (
    <>
      <Header
        user={user}
        profile={profile}
        isLoggedIn={Boolean(user)}
        isAdmin={isAdmin}
        theme={theme}
        onToggleTheme={toggleTheme}
        onError={feed.setError}
      />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-10">
        <section className="mx-auto mb-14 max-w-2xl">
          {user ? (
            <Composer
              userId={user.id}
              nickname={profile?.nickname}
              isAdmin={isAdmin}
              feedVersion={feed.version}
              onPosted={feed.refresh}
            />
          ) : (
            <AuthCard />
          )}
        </section>
        <Feed feed={feed} userId={user?.id ?? null} isAdmin={isAdmin} />
      </main>
      <footer className="border-t border-line py-8 text-center text-xs text-faint">
        <span className="font-serif">Texturebook</span> · 책 속 한 문장을 나누는 곳 ·{' '}
        <GuidelinesLink autoOpen className="underline underline-offset-2 transition hover:text-ink" />
      </footer>
    </>
  );
}
