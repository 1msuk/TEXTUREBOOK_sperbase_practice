/**
 * Supabase / Postgres / Storage 에러를 사용자에게 보여줄 한국어 메시지로 변환합니다.
 * 원본 에러는 개발자 콘솔에 남겨 디버깅에 활용합니다.
 */
const PG_MESSAGES = {
  '23505': '이미 처리된 요청이에요.',
  '23514': '입력값이 허용 범위를 벗어났어요.',
  '42501': '권한이 없어요. 다시 로그인해 주세요.',
  PGRST301: '로그인이 만료됐어요. 다시 로그인해 주세요.',
};

/** DB 트리거가 raise 하는 사용자 정의 에러 (0004_features.sql) */
const RULE_MESSAGES = {
  POST_LIMIT_REACHED: '게시물은 계정당 최대 5개까지 올릴 수 있어요. 기존 글을 지우면 다시 쓸 수 있어요.',
  INVALID_IMAGE_PATH: '사진 정보가 올바르지 않아요. 다시 시도해 주세요.',
  RESERVED_NICKNAME: '사용할 수 없는 닉네임이에요.',
  // 0005_account_deletion.sql
  NOT_AUTHENTICATED: '로그인이 필요해요.',
  IMAGES_REMAIN: '사진이 아직 남아 있어 탈퇴를 멈췄어요. 잠시 후 다시 시도해 주세요.',
};

const AUTH_MESSAGES = {
  'Invalid login credentials': '이메일 또는 비밀번호가 올바르지 않아요.',
  'Email not confirmed': '아직 이메일 인증 전이에요. 메일함의 인증 링크를 눌러 주세요.',
  'For security purposes': '잠시 후 다시 시도해 주세요. (메일 재발송은 1분에 한 번 가능해요)',
  'email rate limit exceeded': '인증 메일 발송 한도를 넘었어요. 잠시 후 다시 시도해 주세요.',
  'rate limit': '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  'User already registered': '이미 가입된 이메일이에요.',
  'Database error saving new user': '가입 정보를 저장하지 못했어요. 닉네임을 바꿔서 다시 시도해 주세요.',
};

const STORAGE_MESSAGES = {
  'exceeded the maximum allowed size': '사진 한 장은 5MB 이하만 올릴 수 있어요.',
  'mime type': 'JPG, PNG, WEBP 사진만 올릴 수 있어요.',
  'row-level security': '사진을 올릴 권한이 없거나, 올릴 수 있는 사진 수를 넘었어요.',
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

function findByIncludes(table, text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  const hit = Object.entries(table).find(([key]) => lower.includes(key.toLowerCase()));
  return hit ? hit[1] : null;
}

export function toAppError(error, fallback = '잠시 후 다시 시도해 주세요.') {
  if (!error) return new AppError(fallback);
  if (error instanceof AppError) return error;

  // 개발 환경에서만 원본 에러를 남김. 배포 환경 콘솔에는 요청 정보 등이 노출되지 않도록 코드만 기록
  if (import.meta.env.DEV) {
    console.error('[Texturebook]', error);
  } else {
    console.error('[Texturebook]', error.code ?? error.statusCode ?? 'UNKNOWN');
  }

  const byRule = RULE_MESSAGES[error.message];
  if (byRule) return new AppError(byRule, error);

  const byCode = error.code && PG_MESSAGES[error.code];
  if (byCode) return new AppError(byCode, error);

  const known = findByIncludes(AUTH_MESSAGES, error.message) ?? findByIncludes(STORAGE_MESSAGES, error.message);
  if (known) return new AppError(known, error);

  if (error.message?.toLowerCase().includes('fetch')) {
    return new AppError('네트워크 연결을 확인해 주세요.', error);
  }
  return new AppError(fallback, error);
}
