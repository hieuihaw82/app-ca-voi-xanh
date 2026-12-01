import { LEVELS } from '../levels/levels';
import { HotspotInfo } from '../types';
import { CHALLENGE_QUESTIONS, HOTSPOTS } from './education';
import { TUTORIAL_STEPS } from './tutorialSteps';

export interface VoiceLine {
  /** Tên tệp WAV (không có đuôi) trong public/audio/voiceover. */
  id: string;
  script: string;
  /** Nhóm để giáo viên dễ duyệt nội dung. */
  group: 'Hướng dẫn' | 'Giới thiệu màn' | 'Câu hỏi' | 'Mẹo kỹ năng';
}

export const FINAL_RESCUE_PROMPT =
  'Vòng cuối! Chờ kim chạy vào vùng xanh lá rồi bấm ném phao cứu bạn nhé!';

export function tipVoiceId(hotspotId: string): string {
  return `meo-${hotspotId}`;
}

export function tipVoiceScript(h: HotspotInfo): string {
  return `${h.title}. ${h.tip}`;
}

export function levelIntroVoiceId(levelId: string): string {
  return `man-${levelId}`;
}

/**
 * Toàn bộ lời thoại của app. Script `npm run giong-doc` dùng danh sách này
 * để thu giọng, và giáo viên duyệt nội dung theo đúng danh sách này.
 */
export function getAllVoiceLines(): VoiceLine[] {
  return [
    ...TUTORIAL_STEPS.map((s) => ({
      id: s.id,
      script: s.voiceScript,
      group: 'Hướng dẫn' as const,
    })),
    ...LEVELS.filter((l) => l.status === 'choi-duoc').map((l) => ({
      id: levelIntroVoiceId(l.id),
      script: l.intro,
      group: 'Giới thiệu màn' as const,
    })),
    ...CHALLENGE_QUESTIONS.map((q) => ({
      id: q.id,
      script: q.prompt,
      group: 'Câu hỏi' as const,
    })),
    { id: 'q-final-rescue-throw', script: FINAL_RESCUE_PROMPT, group: 'Câu hỏi' },
    ...HOTSPOTS.map((h) => ({
      id: tipVoiceId(h.id),
      script: tipVoiceScript(h),
      group: 'Mẹo kỹ năng' as const,
    })),
  ];
}
