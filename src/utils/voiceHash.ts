/**
 * Mã băm ngắn (FNV-1a 32-bit) của một lời thoại.
 *
 * File manifest giọng đọc lưu mã này cho từng tệp WAV. Khi lời thoại trong
 * code bị sửa, mã băm đổi, app biết tệp WAV cũ đã lỗi thời và chuyển sang
 * giọng đọc của trình duyệt cho tới khi chạy lại `npm run giong-doc`.
 */
export function hashVoiceScript(script: string): string {
  const text = script.normalize('NFC').trim();
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export type VoiceManifest = Record<string, string>;

/** Có tệp WAV khớp đúng lời thoại hiện tại hay không. */
export function hasFreshRecording(
  manifest: VoiceManifest,
  id: string,
  script: string
): boolean {
  return manifest[id] === hashVoiceScript(script);
}
