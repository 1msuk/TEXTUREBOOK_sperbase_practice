import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { fetchIsAdmin, fetchProfile } from '../services/authService';

const AuthContext = createContext(null);

/**
 * 세션 + 프로필 + 관리자 여부를 앱 전역에 제공하는 Provider.
 * onAuthStateChange 로 로그인/로그아웃/토큰 갱신을 구독합니다.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id;

  const loadProfile = useCallback(async (id, isActive = () => true) => {
    const [p, admin] = await Promise.all([
      fetchProfile(id).catch(() => null),
      fetchIsAdmin(id).catch(() => false), // 권한 조회 실패 시 안전하게 일반 회원으로 취급
    ]);
    if (!isActive()) return;
    setProfile(p);
    setIsAdmin(admin);
  }, []);

  // 세션이 바뀔 때만 프로필 재조회
  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    let active = true;
    loadProfile(userId, () => active);
    return () => {
      active = false;
    };
  }, [userId, loadProfile]);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, profile, isAdmin, loading }),
    [session, profile, isAdmin, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth 는 AuthProvider 내부에서만 사용할 수 있습니다.');
  return ctx;
}
