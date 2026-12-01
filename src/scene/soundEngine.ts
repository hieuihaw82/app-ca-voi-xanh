import { RescuePhase, SkillMode } from '../types';

/**
 * 100% Procedural Web Audio API Environmental & Interactive Sound Engine
 * for Thể Thao Học Đường Cá Voi Xanh.
 *
 * Environmental Layers:
 *  1. Pool Gutter & Surface Water Bed (modulated pink noise, smoothly shifts to underwater hydrophone filter when camera dives below y=0)
 *  2. Indoor Heated Pool Hall Room Tone (soft warm acoustic air shimmer)
 *  3. Periodic Echoing Pool Hall Water Droplets & Gentle Buoy Bubbles
 *
 * Interactive & Kid-Friendly Audio:
 *  - Cheerful kalimba/marimba clicks & Safety Star reward chime
 *  - Crisp lifeguard whistle chirp on rescue start, buoy throw whoosh, realistic 2-layer water splashdown, and joyful xylophone celebration melody!
 */
export class AquaticSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private hallToneGain: GainNode | null = null;
  private hallToneFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isEnabled = true;
  private isDisposed = false;

  private splashCooldown = 0;
  private bubbleCooldown = 0;
  private envDropCooldown = 2.4;

  public unlock(): void {
    if (this.isDisposed) return;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isEnabled ? 0.78 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 4.0);
      this.startIndoorPoolEnvironment();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Browser may require a direct user click/key gesture
      });
    }
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (enabled) {
      this.unlock();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(enabled ? 0.78 : 0.0, now, 0.06);
    }
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startIndoorPoolEnvironment(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Layer 1: Pool Water Surface & Overflow Gutter Lapping Bed
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = this.noiseBuffer;
    waterSrc.loop = true;

    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 920;
    waterFilter.Q.value = 1.05;

    const waterGain = this.ctx.createGain();
    waterGain.gain.value = 0.2;

    // Slow organic wave LFO sweeping the lapping filter
    const waveLfo = this.ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.24;
    const waveLfoGain = this.ctx.createGain();
    waveLfoGain.gain.value = 210;
    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(waterFilter.frequency);
    waveLfo.start();

    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this.masterGain);
    waterSrc.start();

    this.ambientFilter = waterFilter;
    this.ambientGain = waterGain;

    // Layer 2: Warm Heated Indoor Pool Hall Room Tone & Gutter Shimmer
    const hallSrc = this.ctx.createBufferSource();
    hallSrc.buffer = this.noiseBuffer;
    hallSrc.loop = true;

    const hallFilter = this.ctx.createBiquadFilter();
    hallFilter.type = 'bandpass';
    hallFilter.frequency.value = 340;
    hallFilter.Q.value = 0.7;

    const hallGain = this.ctx.createGain();
    hallGain.gain.value = 0.11;

    hallSrc.connect(hallFilter);
    hallFilter.connect(hallGain);
    hallGain.connect(this.masterGain);
    hallSrc.start(0, 1.35);

    this.hallToneFilter = hallFilter;
    this.hallToneGain = hallGain;
  }

  /**
   * Updates continuous indoor pool environmental audio & rhythmic swimming sounds
   */
  public update(params: {
    dt: number;
    mode: SkillMode;
    rescuePhase: RescuePhase;
    turbulence: number;
    speed: number;
    isPaused: boolean;
    cameraUnderwater: boolean;
  }): void {
    if (this.isDisposed || !this.ctx || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const {
      dt,
      mode,
      rescuePhase,
      turbulence,
      speed,
      isPaused,
      cameraUnderwater,
    } = params;

    // 1. Modulate environmental water bed + indoor hall tone smoothly
    if (this.ambientFilter && this.ambientGain) {
      const targetCutoff = cameraUnderwater
        ? 210 + turbulence * 125
        : 680 + turbulence * 1220;
      const targetVol = isPaused
        ? 0.09
        : cameraUnderwater
        ? 0.3 + turbulence * 0.15
        : 0.16 + turbulence * 0.24;

      this.ambientFilter.frequency.setTargetAtTime(targetCutoff, now, 0.14);
      this.ambientGain.gain.setTargetAtTime(targetVol, now, 0.14);
    }

    if (this.hallToneFilter && this.hallToneGain) {
      // Underwater shifts room tone to a deep resonant warm sub-aquatic hum
      this.hallToneFilter.frequency.setTargetAtTime(
        cameraUnderwater ? 145 : 360 + turbulence * 160,
        now,
        0.18
      );
      this.hallToneGain.gain.setTargetAtTime(
        cameraUnderwater ? 0.18 : 0.09 + turbulence * 0.05,
        now,
        0.18
      );
    }

    // 2. Periodic indoor pool environmental water droplets echoing softly in the hall
    this.envDropCooldown -= dt;
    if (this.envDropCooldown <= 0) {
      this.playEnvironmentalDroplet(cameraUnderwater);
      this.envDropCooldown = 2.6 + Math.random() * 3.4;
    }

    if (isPaused) return;

    // 3. Rhythmic swimming water movements & bubbles synced to active skill mode
    this.splashCooldown -= dt * speed;
    this.bubbleCooldown -= dt * speed;

    if (mode === 'back-float') {
      if (this.splashCooldown <= 0) {
        this.playWaterSwish(0.11, cameraUnderwater ? 250 : 620, 0.34);
        this.splashCooldown = 1.15 + Math.random() * 0.45;
      }
      if (this.bubbleCooldown <= 0) {
        this.playBubblePop(cameraUnderwater ? 0.15 : 0.05);
        this.bubbleCooldown = 1.2 + Math.random() * 0.85;
      }
    } else if (mode === 'tread-water') {
      if (this.splashCooldown <= 0) {
        this.playWaterSwish(
          cameraUnderwater ? 0.21 : 0.17,
          cameraUnderwater ? 300 : 800,
          0.27
        );
        this.splashCooldown = 0.6 + Math.random() * 0.18;
      }
      if (this.bubbleCooldown <= 0) {
        this.playBubblePop(cameraUnderwater ? 0.22 : 0.09);
        this.bubbleCooldown = 0.34 + Math.random() * 0.26;
      }
    } else if (mode === 'indirect-rescue') {
      if (
        rescuePhase === 'idle' ||
        rescuePhase === 'throwing' ||
        rescuePhase === 'missed'
      ) {
        if (this.splashCooldown <= 0) {
          this.playWaterSwish(
            cameraUnderwater ? 0.22 : 0.32,
            cameraUnderwater ? 370 : 1280,
            0.22
          );
          this.splashCooldown = 0.28 + Math.random() * 0.16;
        }
      } else if (rescuePhase === 'pulling') {
        if (this.splashCooldown <= 0) {
          this.playWaterSwish(0.16, cameraUnderwater ? 275 : 740, 0.36);
          this.splashCooldown = 0.54;
        }
        if (this.bubbleCooldown <= 0) {
          this.playBubblePop(0.11);
          this.bubbleCooldown = 0.42 + Math.random() * 0.22;
        }
      }
    }
  }

  /**
   * Gentle echoing pool hall water drip / underwater ambient bubble
   */
  private playEnvironmentalDroplet(cameraUnderwater: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';

    if (cameraUnderwater) {
      const f = 220 + Math.random() * 140;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.9, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      // Classic bright pool-hall tile droplet "plip" + soft echo repeat
      const f = 980 + Math.random() * 480;
      osc.frequency.setValueAtTime(f * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.045);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);

      // Soft tiled-hall reflection echo 135ms later
      const echoOsc = this.ctx.createOscillator();
      const echoGain = this.ctx.createGain();
      echoOsc.type = 'sine';
      echoOsc.frequency.setValueAtTime(f * 0.75, now + 0.135);
      echoOsc.frequency.exponentialRampToValueAtTime(f * 1.4, now + 0.18);
      echoGain.gain.setValueAtTime(0.001, now + 0.135);
      echoGain.gain.linearRampToValueAtTime(0.018, now + 0.145);
      echoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      echoOsc.connect(echoGain);
      echoGain.connect(this.masterGain);
      echoOsc.start(now + 0.135);
      echoOsc.stop(now + 0.22);
    }
  }

  /**
   * Cheerful wooden marimba / aquatic droplet pop for kid-friendly buttons
   */
  public playUiClick(pitchMultiplier = 1.0): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 580 * pitchMultiplier;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /**
   * Sparkly cheerful 2-note chime when a child earns a Safety Star
   */
  public playStarChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const freqs = [783.99, 1046.5]; // G5 -> C6 cheerful sparkle
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  /**
   * Upbeat 3-note start fanfare when beginning Quick Challenge
   */
  public playChallengeStart(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }

  /**
   * Gentle friendly wooden double-boop when selecting a wrong hotspot
   */
  public playWrongTone(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const notes = [330, 261.63]; // E4 -> C4 gentle downward nudge
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t0 = now + i * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.15, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  /**
   * Crisp soft woodblock tick for final 3 seconds of challenge timer
   */
  public playCountdownTick(): void {
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.04);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * Subtle dive whoosh when camera enters or surfaces from underwater
   */
  public playCameraDive(goingUnderwater: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(goingUnderwater ? 1150 : 260, now);
    filter.frequency.exponentialRampToValueAtTime(
      goingUnderwater ? 210 : 1220,
      now + 0.36
    );

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.39);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.5, 0.42);
  }

  /**
   * Short friendly lifeguard whistle + air whoosh when throwing the rescue buoy
   */
  public playBuoyThrow(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    // Gentle short lifeguard alert trill
    const wOsc = this.ctx.createOscillator();
    const wMod = this.ctx.createOscillator();
    const wModGain = this.ctx.createGain();
    const wGain = this.ctx.createGain();

    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(2480, now);
    wMod.type = 'sine';
    wMod.frequency.setValueAtTime(34, now);
    wModGain.gain.setValueAtTime(95, now);
    wMod.connect(wModGain);
    wModGain.connect(wOsc.frequency);

    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.085, now + 0.025);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    wOsc.connect(wGain);
    wGain.connect(this.masterGain);
    wOsc.start(now);
    wMod.start(now);
    wOsc.stop(now + 0.21);
    wMod.stop(now + 0.21);

    // Buoy air-arc whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(320, now + 0.05);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.48);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now + 0.05, Math.random(), 0.48);
  }

  /**
   * Realistic two-layer water splashdown when the buoy hits the pool
   */
  public playSplashdown(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    const plopOsc = this.ctx.createOscillator();
    const plopGain = this.ctx.createGain();
    plopOsc.type = 'sine';
    plopOsc.frequency.setValueAtTime(180, now);
    plopOsc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
    plopOsc.frequency.exponentialRampToValueAtTime(300, now + 0.22);

    plopGain.gain.setValueAtTime(0.001, now);
    plopGain.gain.linearRampToValueAtTime(0.36, now + 0.015);
    plopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    plopOsc.connect(plopGain);
    plopGain.connect(this.masterGain);
    plopOsc.start(now);
    plopOsc.stop(now + 0.29);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(460, now + 0.58);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.46, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.68);
  }

  /**
   * Joyful xylophone victory arpeggio when the swimmer reaches the pool edge safely
   */
  public playRescueSuccess(): void {
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.58);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.62);
    });
  }

  private playWaterSwish(volume: number, cutoffHz: number, duration: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.3;
    filter.frequency.setValueAtTime(cutoffHz * 0.75, now);
    filter.frequency.exponentialRampToValueAtTime(
      cutoffHz * 1.25,
      now + duration * 0.45
    );
    filter.frequency.exponentialRampToValueAtTime(cutoffHz * 0.65, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 2.0, duration + 0.05);
  }

  private playBubblePop(volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const startF = 280 + Math.random() * 240;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 2.4, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.ambientGain = null;
    this.ambientFilter = null;
    this.hallToneGain = null;
    this.hallToneFilter = null;
    this.noiseBuffer = null;
  }
}
