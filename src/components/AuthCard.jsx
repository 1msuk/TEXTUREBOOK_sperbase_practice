import { useEffect, useState } from 'react';
import Mascot from './Mascot';
import { resendConfirmation, signIn, signUp } from '../services/authService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SEC = 60; // Supabase 재발송 제한과 동일

/** 인증 코드 중 '메일 다시 보내기' 버튼을 보여줄 경우 */
const RESENDABLE_CODES = new Set(['email_not_confirmed', 'user_already_exists', 'otp_expired']);

/**
 * 인증 메일 링크가 만료·재사용된 경우 Supabase 는 #error_code=otp_expired 처럼
 * URL 에 오류를 붙여 돌려보냅니다. 첫 렌더에서 읽어 안내하고 주소창은 정리합니다.
 */
function readAuthLinkError() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(
    window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.search.slice(1),
  );
  const code = params.get('error_code');
  if (!code) return null;
  window.history.replaceState(null, '', window.location.pathname);
  return {
    type: 'error',
    code,
    text:
      code === 'otp_expired'
        ? '인증 링크가 만료됐거나 이미 사용됐어요. 이메일을 입력하고 인증 메일을 다시 받아 주세요.'
        : '인증 링크에 문제가 있어요. 다시 시도해 주세요.',
  };
}

/** 로그인 / 회원가입 겸용 카드 (iOS 세그먼트 컨트롤 스타일 탭) */
export default function AuthCard() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [form, setForm] = useState({ email: '', password: '', nickname: '' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(readAuthLinkError); // { type, text, code? }
  const [cooldown, setCooldown] = useState(0);

  // 재발송 쿨다운 타이머
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const isSignUp = mode === 'signup';
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    if (!EMAIL_RE.test(form.email)) return '이메일 형식을 확인해 주세요.';
    if (form.password.length < 6) return '비밀번호는 6자 이상이어야 해요.';
    if (isSignUp) {
      const len = form.nickname.trim().length;
      if (len < 2 || len > 20) return '닉네임은 2~20자로 정해 주세요.';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const invalid = validate();
    if (invalid) return setMessage({ type: 'error', text: invalid });

    setSubmitting(true);
    setMessage(null);
    try {
      if (isSignUp) {
        const { needsEmailConfirm } = await signUp({
          email: form.email.trim(),
          password: form.password,
          nickname: form.nickname.trim(),
        });
        if (needsEmailConfirm) {
          setMessage({ type: 'info', text: '인증 메일을 보냈어요! 메일함과 스팸함을 확인해 주세요.' });
          setMode('signin');
        }
      } else {
        await signIn({ email: form.email.trim(), password: form.password });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message, code: err.code });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) {
      return setMessage({ type: 'error', text: '인증 메일을 받을 이메일을 먼저 입력해 주세요.', code: message?.code });
    }
    setSubmitting(true);
    try {
      await resendConfirmation(email);
      // 계정 존재 여부를 노출하지 않도록 결과와 무관하게 같은 문구 사용
      setMessage({ type: 'info', text: '가입 대기 중인 계정이라면 인증 메일을 다시 보냈어요. 스팸함도 확인해 주세요.' });
      setCooldown(RESEND_COOLDOWN_SEC);
      setMode('signin');
    } catch (err) {
      setMessage({ type: 'error', text: err.message, code: message?.code });
    } finally {
      setSubmitting(false);
    }
  };

  const canResend = message?.type === 'error' && RESENDABLE_CODES.has(message.code);

  return (
    <div className="mx-auto w-full max-w-sm animate-rise">
      <div className="mb-6 flex flex-col items-center text-center">
        <Mascot size={96} className="animate-floaty" mood={isSignUp ? 'wow' : 'happy'} />
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-900">Texturebook</h1>
        <p className="mt-1.5 text-[15px] text-navy-400">책 속 한 문장, 함께 나눠요</p>
      </div>

      <div className="card p-6">
        {/* 세그먼트 컨트롤 */}
        <div className="relative mb-6 grid grid-cols-2 rounded-full bg-navy-50 p-1 ring-1 ring-inset ring-navy-100">
          <span
            className={`absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-white shadow-soft transition-transform duration-300 ${
              isSignUp ? 'translate-x-[calc(100%+0px)]' : 'translate-x-0'
            }`}
            style={{ left: 4 }}
            aria-hidden
          />
          {[
            ['signin', '로그인'],
            ['signup', '회원가입'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key);
                setMessage(null);
              }}
              className={`relative z-10 py-2 text-sm font-semibold transition-colors ${
                mode === key ? 'text-navy-900' : 'text-navy-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {isSignUp && (
            <input
              className="input"
              placeholder="닉네임 (2~20자)"
              value={form.nickname}
              onChange={update('nickname')}
              maxLength={20}
              autoComplete="nickname"
            />
          )}
          <input
            className="input"
            type="email"
            placeholder="이메일"
            value={form.email}
            onChange={update('email')}
            autoComplete="email"
          />
          <input
            className="input"
            type="password"
            placeholder="비밀번호 (6자 이상)"
            value={form.password}
            onChange={update('password')}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />

          {message && (
            <p
              role={message.type === 'error' ? 'alert' : 'status'}
              className={`rounded-2xl px-4 py-2.5 text-sm ${
                message.type === 'error' ? 'bg-rose-50 text-rose-600' : 'bg-navy-50 text-navy-700'
              }`}
            >
              {message.text}
            </p>
          )}

          {canResend && (
            <button
              type="button"
              onClick={handleResend}
              disabled={submitting || cooldown > 0}
              className="w-full rounded-full py-2.5 text-sm font-semibold text-navy-600 ring-1 ring-inset ring-navy-200 transition hover:bg-navy-50 disabled:opacity-50"
            >
              {cooldown > 0 ? `인증 메일 다시 보내기 (${cooldown}초)` : '인증 메일 다시 보내기'}
            </button>
          )}

          <button type="submit" className="btn-primary w-full py-3 text-[15px]" disabled={submitting}>
            {submitting ? '잠시만요…' : isSignUp ? '시작하기' : '로그인'}
          </button>
        </form>
      </div>

      <p className="mt-5 text-center text-xs text-navy-300">
        로그인 없이도 아래 피드를 둘러볼 수 있어요
      </p>
    </div>
  );
}
