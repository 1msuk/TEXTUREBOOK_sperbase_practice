import AuthCard from './components/AuthCard';
import Composer from './components/Composer';
import Feed from './components/Feed';
import Header from './components/Header';
import { useAuth } from './hooks/useAuth';
import { useFeed } from './hooks/useFeed';

export default function App() {
  const { user, profile, loading } = useAuth();
  const feed = useFeed(user?.id ?? null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy-100 border-t-navy-600" />
      </div>
    );
  }

  return (
    <>
      <Header profile={profile} isLoggedIn={Boolean(user)} onError={feed.setError} />
      <main className="mx-auto max-w-2xl space-y-8 px-5 pb-24 pt-8">
        {user ? (
          <Composer nickname={profile?.nickname} onPosted={feed.refresh} />
        ) : (
          <AuthCard />
        )}
        <Feed feed={feed} userId={user?.id ?? null} />
      </main>
      <footer className="pb-10 text-center text-xs text-navy-300">
        Texturebook Lite · React + Supabase
      </footer>
    </>
  );
}
