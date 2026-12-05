import { appBaseUrl } from './storageKeys';
import { hasFreshRecording, VoiceManifest } from './voiceHash';

export type VoiceoverStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface VoiceoverState {
  status: VoiceoverStatus;
  /** Mã lời thoại đang phát (bước hướng dẫn, câu hỏi, mẹo...). */
  stepId: string | null;
  errorMessage: string | null;
  source: 'wav' | 'browser' | null;
}

type StateListener = (state: VoiceoverState) => void;

/** Thư mục giọng đọc, theo đường dẫn gốc của app (vd. /hanh-trinh/audio/voiceover). */
const VOICE_DIR = `${appBaseUrl()}audio/voiceover`;
const IDLE_STATE: VoiceoverState = {
  status: 'idle',
  stepId: null,
  errorMessage: null,
  source: null,
};

/**
 * Phát lời thoại tiếng Việt cho trẻ.
 *
 * Ưu tiên tệp WAV thu sẵn trong public/audio/voiceover (tạo bằng
 * `npm run giong-doc`). Nếu chưa có tệp, hoặc tệp không còn khớp lời thoại,
 * app đọc bằng giọng tiếng Việt có sẵn của trình duyệt. Nhờ vậy app chạy
 * được như một trang web tĩnh, không cần server hay khoá API.
 */
class VoiceoverPlayer {
  private manifestPromise: Promise<VoiceManifest> | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private playToken = 0;
  private listeners = new Set<StateListener>();
  private state: VoiceoverState = IDLE_STATE;

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): VoiceoverState {
    return this.state;
  }

  private emit(next: VoiceoverState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  private loadManifest(): Promise<VoiceManifest> {
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(`${VOICE_DIR}/manifest.json`)
        .then((res) => (res.ok ? res.json() : {}))
        .then((data) =>
          data && typeof data === 'object' ? (data as VoiceManifest) : {}
        )
        .catch(() => ({}));
    }
    return this.manifestPromise;
  }

  /** Tải trước tệp WAV (nếu có) để lần phát sau không bị trễ. */
  prefetch(id: string, script: string): void {
    void this.loadManifest().then((manifest) => {
      if (!hasFreshRecording(manifest, id, script)) return;
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'audio';
      link.href = `${VOICE_DIR}/${encodeURIComponent(id)}.wav`;
      document.head.appendChild(link);
    });
  }

  stop(): void {
    this.playToken++;
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Bỏ qua lỗi huỷ giọng đọc của trình duyệt
      }
    }
    if (this.state.status !== 'idle') {
      this.emit(IDLE_STATE);
    }
  }

  async play(id: string, script: string): Promise<void> {
    this.stop();
    const token = ++this.playToken;
    this.emit({ status: 'loading', stepId: id, errorMessage: null, source: null });

    const manifest = await this.loadManifest();
    if (token !== this.playToken) return;

    if (!hasFreshRecording(manifest, id, script)) {
      this.speakWithBrowser(id, script, token);
      return;
    }

    const audio = new Audio(`${VOICE_DIR}/${encodeURIComponent(id)}.wav`);
    audio.volume = 0.96;
    this.activeAudio = audio;

    audio.onended = () => {
      if (token !== this.playToken) return;
      this.activeAudio = null;
      this.emit(IDLE_STATE);
    };
    audio.onerror = () => {
      if (token !== this.playToken) return;
      this.activeAudio = null;
      this.speakWithBrowser(id, script, token);
    };

    try {
      await audio.play();
      if (token !== this.playToken) {
        audio.pause();
        return;
      }
      this.emit({ status: 'playing', stepId: id, errorMessage: null, source: 'wav' });
    } catch {
      // Trình duyệt chặn tự phát âm thanh trước khi trẻ chạm vào màn hình.
      if (token !== this.playToken) return;
      this.activeAudio = null;
      this.emit({
        status: 'error',
        stepId: id,
        errorMessage: 'Chạm vào nút loa để nghe Cá Voi Xanh nói nhé!',
        source: null,
      });
    }
  }

  /** Luôn đọc bằng giọng trình duyệt (nút dự phòng). */
  playBrowserSpeech(id: string, script: string): void {
    this.stop();
    this.speakWithBrowser(id, script, ++this.playToken);
  }

  private speakWithBrowser(id: string, script: string, token: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({
        status: 'error',
        stepId: id,
        errorMessage: 'Máy này chưa có giọng đọc tiếng Việt.',
        source: null,
      });
      return;
    }

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.95;
    utterance.pitch = 1.08;
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) utterance.voice = viVoice;

    utterance.onstart = () => {
      if (token !== this.playToken) return;
      this.emit({ status: 'playing', stepId: id, errorMessage: null, source: 'browser' });
    };
    utterance.onend = () => {
      if (token !== this.playToken) return;
      this.emit(IDLE_STATE);
    };
    utterance.onerror = () => {
      if (token !== this.playToken) return;
      this.emit({
        status: 'error',
        stepId: id,
        errorMessage: 'Chưa phát được giọng đọc. Chạm nút loa để thử lại nhé!',
        source: null,
      });
    };

    this.emit({ status: 'playing', stepId: id, errorMessage: null, source: 'browser' });
    window.speechSynthesis.speak(utterance);
  }

  dispose(): void {
    this.stop();
  }
}

export const voiceoverPlayer = new VoiceoverPlayer();
