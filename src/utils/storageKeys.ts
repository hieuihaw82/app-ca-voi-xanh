/**
 * Khoá localStorage của app. App chạy ở cavoixanhkontum.com/hanh-trinh/, dùng
 * chung origin với website, nên mọi khoá có tiền tố riêng để không đụng dữ liệu
 * của website.
 */
export const STORAGE_PREFIX = 'cvx-hanh-trinh:';

export const STORAGE_KEYS = {
  profile: `${STORAGE_PREFIX}ho-so-v1`,
  leaderboard: `${STORAGE_PREFIX}bang-thanh-tich-v1`,
  lastPlayerName: `${STORAGE_PREFIX}ten-gan-nhat-v1`,
  teacherMode: `${STORAGE_PREFIX}che-do-giao-vien`,
} as const;

/** Đường dẫn gốc của app (vd. "/hanh-trinh/"), luôn kết thúc bằng "/". */
export function appBaseUrl(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}
