import { supabase } from '../lib/supabase';
import { AppError, toAppError } from './errors';

export const BUCKET = 'post-images';
export const MAX_IMAGES = 3;

const MAX_SIDE = 1600; // 긴 변 기준 최대 픽셀
const MAX_INPUT_BYTES = 25 * 1024 * 1024; // 원본 파일 허용 크기 (압축 전)
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 버킷 제한과 동일

function canvasToBlob(canvas, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

/**
 * 사진을 브라우저에서 줄여 JPEG 로 다시 저장합니다.
 * - 용량/로딩 속도 절약
 * - 다시 그리면서 EXIF(촬영 위치 GPS 등) 메타데이터가 제거되어 개인정보 보호에도 도움
 */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new AppError('사진 파일만 올릴 수 있어요.');
  if (file.size > MAX_INPUT_BYTES) throw new AppError('사진이 너무 커요. 25MB 이하로 골라 주세요.');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AppError('이 사진 형식은 읽을 수 없어요. JPG나 PNG로 올려 주세요.');
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // 투명 PNG → JPEG 변환 시 검은 배경 방지
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await canvasToBlob(canvas, quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new AppError('사진을 줄이지 못했어요. 다른 사진으로 시도해 주세요.');
}

/** 압축된 사진들을 '<userId>/<uuid>.jpg' 경로로 올리고 경로 목록을 반환. 하나라도 실패하면 올린 것을 지웁니다. */
export async function uploadImages(userId, blobs) {
  const paths = [];
  try {
    for (const blob of blobs) {
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      });
      if (error) throw toAppError(error, '사진을 올리지 못했어요.');
      paths.push(path);
    }
    return paths;
  } catch (e) {
    await removeImages(paths);
    throw e;
  }
}

/** 사진 삭제. 게시글 삭제 후 정리용이라 실패해도 화면 흐름은 막지 않습니다. */
export async function removeImages(paths) {
  if (!paths?.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error && import.meta.env.DEV) console.warn('[Texturebook] 사진 정리 실패', error);
}

export function imageUrl(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
