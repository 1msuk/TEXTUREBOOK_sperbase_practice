import { useEffect, useState } from 'react';
import GuidelinesLink from './Guidelines';
import Mascot from './Mascot';
import { resendConfirmation, signIn, signUp } from '../services/authService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SEC = 60; // Supabase 재발송 제한과 동일

/** 인증 코드 중 '메일 다시 보내기' 버튼을 보여줄 경우 */
const RESENDABLE_CODES = new Set(['email_not_confirmed', 'user_already_exists', 'otp_expired']);

/** 관리자 사칭 방지: 화면에서 먼저 막고, DB 트리거가 한 번 더 막습니다. */
const RESERVED = ['관리자', '운영자', 'admin', 'administrator'];
const isReserved = (name) => RESERVED.includes(name.replace(/\s/g, '').toLowerCase());

/** 개인정보 수집·이용 동의 문구 (내용이 바뀌면 PRIVACY_VERSION 도 함께 바꿉니다) */
export const PRIVACY_VERSION = '2026-12-18.2'; // 탈퇴 후 게시물 보존 안내 추가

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

function PrivacyTerms() {
  return (
    <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-line bg-subtle/60 p-3.5 text-xs leading-relaxed text-muted">
      <p className="font-semibold text-ink">개인정보 수집·이용 안내</p>
      <ul className="list-disc space-y-1 pl-4">
        <li>
          <b className="font-medium text-ink">수집 항목</b>: 이메일 주소, 닉네임, 비밀번호(암호화 저장), 작성한 글·사진·댓글
        </li>
        <li>
          <b className="font-medium text-ink">이용 목적</b>: 회원 식별 및 로그인, 게시물 작성·관리, 부정 이용 방지
        </li>
        <li>
          <b className="font-medium text-ink">보유 기간</b>: 회원 탈퇴 시까지 (탈퇴 요청 시 지체 없이 파기). 단, 작성한 글·댓글은 작성자 정보 없이 '탈퇴한 독자'로 남으며, 원하지 않으면 탈퇴 전에 직접 삭제할 수 있어요
        </li>
        <li>
          <b className="font-medium text-ink">처리 위탁</b>: Supabase(데이터베이스·인증·파일 저장), Render(웹 호스팅).
          해외 서버에 저장될 수 있어요.
        </li>
        <li>동의를 거부할 수 있으며, 거부하면 회원가입을 할 수 없어요.</li>
      </ul>
    </div>
  );
}

function Check({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-ink"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

/** 로그인 / 회원가입 겸용 카드 */
export default function AuthCard() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [form, setForm] = useState({ email: '', password: '', nickname: '' });
  const [agree, setAgree] = useState({ privacy: false, age: false });
  const [showTerms, setShowTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(readAuthLinkError); // { type: 'error' | 'info', text, code? }
  const [cooldown, setCooldown] = useState(0);

  // 재발송 쿨다운 타이머
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const isSignUp = mode === 'signup';
  const allAgreed = agree.privacy && agree.age;
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    if (!EMAIL_RE.test(form.email.trim())) return '이메일 형식을 확인해 주세요.';
    if (form.password.length < 6) return '비밀번호는 6자 이상이어야 해요.';
    if (isSignUp) {
      const nick = form.nickname.trim();
      if (nick.length < 2 || nick.length > 20) return '닉네임은 2~20자로 정해 주세요.';
      if (isReserved(nick)) return '사용할 수 없는 닉네임이에요.';
      if (!allAgreed) return '필수 항목에 모두 동의해 주세요.';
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
          privacyVersion: PRIVACY_VERSION,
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

  const switchMode = (key) => {
    setMode(key);
    setMessage(null);
  };

  return (
    <div className="mx-auto w-full max-w-sm animate-rise">
      <div className="mb-8 flex flex-col items-center text-center">
        <Mascot size={88} className="animate-floaty" mood={isSignUp ? 'wow' : 'happy'} />
        <h1 className="mt-5 font-serif text-3xl font-bold tracking-tight">Texturebook</h1>
        <p className="mt-2 text-[15px] text-muted">책 속 한 문장, 함께 나눠요</p>
      </div>

      <div className="card p-6">
        {/* 탭 */}
        <div className="mb-6 grid grid-cols-2 border-b border-line text-sm font-semibold">
          {[
            ['signin', '로그인'],
            ['signup', '회원가입'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => switchMode(key)}
              className={`-mb-px border-b-2 pb-2.5 transition-colors ${
                mode === key ? 'border-ink text-ink' : 'border-transparent text-faint hover:text-muted'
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

          {isSignUp && (
            <div className="space-y-2.5 rounded-lg border border-line p-3.5">
              <Check checked={allAgreed} onChange={(v) => setAgree({ privacy: v, age: v })}>
                <span className="font-semibold">전체 동의</span>
              </Check>
              <div className="border-t border-line" />
              <div className="flex items-start justify-between gap-2">
                <Check checked={agree.privacy} onChange={(v) => setAgree((a) => ({ ...a, privacy: v }))}>
                  <span className="text-accent">[필수]</span> 개인정보 수집·이용 동의
                </Check>
                <button
                  type="button"
                  className="shrink-0 text-xs text-faint underline underline-offset-2 hover:text-ink"
                  onClick={() => setShowTerms((s) => !s)}
                  aria-expanded={showTerms}
                >
                  {showTerms ? '접기' : '보기'}
                </button>
              </div>
              {showTerms && <PrivacyTerms />}
              <Check checked={agree.age} onChange={(v) => setAgree((a) => ({ ...a, age: v }))}>
                <span className="text-accent">[필수]</span> 만 14세 이상이에요
              </Check>
              <p className="pl-[26px] text-xs text-faint">
                가입 전에{' '}
                <GuidelinesLink className="font-medium text-ink underline underline-offset-2">
                  텍스처북 이용 부탁
                </GuidelinesLink>
                을 한 번 읽어 주세요.
              </p>
            </div>
          )}

          {message && (
            <p
              role={message.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg px-4 py-2.5 text-sm ${
                message.type === 'error' ? 'border border-danger/30 bg-danger/5 text-danger' : 'bg-subtle text-ink'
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
              className="btn-ghost w-full border border-line py-2.5"
            >
              {cooldown > 0 ? `인증 메일 다시 보내기 (${cooldown}초)` : '인증 메일 다시 보내기'}
            </button>
          )}

          <button
            type="submit"
            className="btn-primary w-full py-3 text-[15px]"
            disabled={submitting || (isSignUp && !allAgreed)}
          >
            {submitting ? '잠시만요…' : isSignUp ? '동의하고 시작하기' : '로그인'}
          </button>
        </form>
      </div>

      <p className="mt-5 text-center text-xs text-faint">로그인 없이도 아래 서재를 둘러볼 수 있어요</p>
    </div>
  );
}
