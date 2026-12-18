/**
 * Supabase / Postgres 에러를 사용자에게 보여줄 한국어 메시지로 변환합니다.
 * 원본 에러는 개발자 콘솔에 남겨 디버깅에 활용합니다.
 */
const PG_MESSAGES = {
  '23505': '이미 처리된 요청이에요.',
  '23514': '입력값이 허용 범위를 벗어났어요.',
  '42501': '권한이 없어요. 다시 로그인해 주세요.',
  PGRST301: '로그인이 만료됐어요. 다시 로그인해 주세요.',
};

const AUTH_MESSAGES = {
  'Invalid login credentials': '이메일 또는 비밀번호가 올바르지 않아요.',
  'Email not confirmed': '아직 이메일 인증 전이에요. 메일함의 인증 링크를 눌러 주세요.',
  'For security purposes': '잠시 후 다시 시도해 주세요. (메일 재발송은 1분에 한 번 가능해요)',
  'rate limit': '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  'User already registered': '이미 가입된 이메일이에요.',
};

export class AppError extends Error {
  /**
   * @param {string} message 사용자에게 보여줄 한국어 메시지
   * @param {unknown} [cause] 원본 에러
   * @param {string} [code] UI 분기용 코드 (예: 'email_not_confirmed')
   */
  constructor(message, cause, code) {
    super(message);
    this.name = 'AppError';
    this.cause = cause;
    this.code = code ?? cause?.code;
  }
}

export function toAppError(error, fallback = '잠시 후 다시 시도해 주세요.') {
  if (!error) return new AppError(fallback);
  if (error instanceof AppError) return error;

  // 개발 환경에서만 원본 에러를 남김. 배포 환경 콘솔에는 요청 정보 등이 노출되지 않도록 코드만 기록
  if (import.meta.env.DEV) {
    console.error('[Texturebook]', error);
  } else {
    console.error('[Texturebook]', error.code ?? 'UNKNOWN');
  }

  const byCode = error.code && PG_MESSAGES[error.code];
  if (byCode) return new AppError(byCode, error);

  const byAuth = Object.entries(AUTH_MESSAGES).find(([key]) =>
    error.message?.includes(key),
  );
  if (byAuth) return new AppError(byAuth[1], error);

  if (error.message?.toLowerCase().includes('fetch')) {
    return new AppError('네트워크 연결을 확인해 주세요.', error);
  }
  return new AppError(fallback, error);
}
