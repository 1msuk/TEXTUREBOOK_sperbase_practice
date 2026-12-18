import { useState } from 'react';
import Mascot from './Mascot';
import { signIn, signUp } from '../services/authService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 로그인 / 회원가입 겸용 카드 (iOS 세그먼트 컨트롤 스타일 탭) */
export default function AuthCard() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [form, setForm] = useState({ email: '', password: '', nickname: '' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'error' | 'info', text }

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
          setMessage({ type: 'info', text: '인증 메일을 보냈어요! 메일함을 확인해 주세요.' });
          setMode('signin');
        }
      } else {
        await signIn({ email: form.email.trim(), password: form.password });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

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
