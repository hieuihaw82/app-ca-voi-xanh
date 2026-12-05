import { useCallback, useState } from 'react';
import { STORAGE_KEYS } from '../utils/storageKeys';

const STORAGE_KEY = STORAGE_KEYS.teacherMode;

function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Chế độ giáo viên: hiện các nút điều khiển chi tiết (góc camera, tốc độ,
 * gợn sóng, xuyên nước, nhãn 3D, rung). Trẻ chỉ thấy giao diện đơn giản.
 * Lựa chọn được nhớ trên máy để giáo viên không phải bật lại mỗi buổi.
 */
export function useTeacherMode(): [boolean, () => void] {
  const [enabled, setEnabled] = useState<boolean>(readStored);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Trình duyệt chặn lưu trữ: vẫn đổi chế độ trong phiên này
      }
      return next;
    });
  }, []);

  return [enabled, toggle];
}
