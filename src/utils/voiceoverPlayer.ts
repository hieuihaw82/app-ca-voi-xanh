export type VoiceoverStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface VoiceoverState {
  status: VoiceoverStatus;
  stepId: string | null;
  errorMessage: string | null;
  source: 'wav' | 'browser' | null;
}

type StateListener = (state: VoiceoverState) => void;

class TutorialVoiceoverPlayer {
  private blobUrlCache = new Map<string, string>();
  private inflightFetches = new Map<string, Promise<string>>();
  private activeAudio: HTMLAudioElement | null = null;
  private playToken = 0;
  private listeners = new Set<StateListener>();
  private state: VoiceoverState = {
    status: 'idle',
    stepId: null,
    errorMessage: null,
    source: null,
  };

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: VoiceoverState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  private async fetchStepBlobUrl(stepId: string): Promise<string> {
    const cached = this.blobUrlCache.get(stepId);
    if (cached) return cached;

    const pending = this.inflightFetches.get(stepId);
    if (pending) return pending;

    const promise = (async () => {
      const response = await fetch(
        `/api/voiceover/${encodeURIComponent(stepId)}`
      );
      if (!response.ok) {
        let serverError = 'Không thể tải âm thanh lời thoại lúc này.';
        try {
          const body = (await response.json()) as { error?: string };
          if (body?.error) serverError = body.error;
        } catch {
          // Non-JSON error response
        }
        throw new Error(serverError);
      }

      const blob = await response.blob();
      if (blob.size < 44) {
        throw new Error('Tệp âm thanh lời thoại không hợp lệ.');
      }
      const url = URL.createObjectURL(blob);
      this.blobUrlCache.set(stepId, url);
      return url;
    })();

    this.inflightFetches.set(stepId, promise);
    try {
      return await promise;
    } finally {
      this.inflightFetches.delete(stepId);
    }
  }

  prefetchStep(stepId: string): void {
    if (this.blobUrlCache.has(stepId) || this.inflightFetches.has(stepId)) {
      return;
    }
    this.fetchStepBlobUrl(stepId).catch(() => {
      // Prefetch is best-effort; errors surface only on active play
    });
  }

  stop(): void {
    this.playToken++;
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancel errors
      }
    }
    if (this.state.status !== 'idle') {
      this.emit({
        status: 'idle',
        stepId: null,
        errorMessage: null,
        source: null,
      });
    }
  }

  async playStep(stepId: string): Promise<void> {
    this.stop();
    const token = ++this.playToken;

    this.emit({
      status: 'loading',
      stepId,
      errorMessage: null,
      source: 'wav',
    });

    try {
      const blobUrl = await this.fetchStepBlobUrl(stepId);
      if (token !== this.playToken) return;

      const audio = new Audio(blobUrl);
      audio.volume = 0.96;
      this.activeAudio = audio;

      audio.onended = () => {
        if (token !== this.playToken) return;
        this.activeAudio = null;
        this.emit({
          status: 'idle',
          stepId: null,
          errorMessage: null,
          source: null,
        });
      };

      audio.onerror = () => {
        if (token !== this.playToken) return;
        this.activeAudio = null;
        this.emit({
          status: 'error',
          stepId,
          errorMessage: 'Trình duyệt không phát được tệp âm thanh lời thoại.',
          source: null,
        });
      };

      await audio.play();
      if (token !== this.playToken) {
        audio.pause();
        return;
      }

      this.emit({
        status: 'playing',
        stepId,
        errorMessage: null,
        source: 'wav',
      });
    } catch (err) {
      if (token !== this.playToken) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể phát âm thanh lời thoại lúc này.';
      this.emit({
        status: 'error',
        stepId,
        errorMessage: message,
        source: null,
      });
    }
  }

  playBrowserSpeech(stepId: string, script: string): void {
    this.stop();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({
        status: 'error',
        stepId,
        errorMessage: 'Trình duyệt này không hỗ trợ giọng đọc nội bộ.',
        source: null,
      });
      return;
    }

    const token = ++this.playToken;
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.96;
    utterance.pitch = 1.08;

    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith('vi')
    );
    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => {
      if (token !== this.playToken) return;
      this.emit({
        status: 'playing',
        stepId,
        errorMessage: null,
        source: 'browser',
      });
    };

    utterance.onend = () => {
      if (token !== this.playToken) return;
      this.emit({
        status: 'idle',
        stepId: null,
        errorMessage: null,
        source: null,
      });
    };

    utterance.onerror = () => {
      if (token !== this.playToken) return;
      this.emit({
        status: 'error',
        stepId,
        errorMessage: 'Không thể phát giọng đọc trình duyệt.',
        source: null,
      });
    };

    window.speechSynthesis.speak(utterance);
  }

  dispose(): void {
    this.stop();
    for (const url of this.blobUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobUrlCache.clear();
  }
}

export const voiceoverPlayer = new TutorialVoiceoverPlayer();
