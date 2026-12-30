const SFX_DEBOUNCE_MS = 25;

type ElementAudioKind = 'fire' | 'ice' | 'wind' | 'thunder' | 'dark';

const SPECIAL_FREQ_MAP: Record<ElementAudioKind, [number, number, OscillatorType]> = {
  fire: [320, 95, 'sawtooth'],
  ice: [760, 1280, 'triangle'],
  wind: [540, 260, 'sine'],
  thunder: [160, 58, 'square'],
  dark: [220, 68, 'sawtooth'],
};

const PICKUP_NOTES = [523, 659, 784];
const VICTORY_NOTES = [523.25, 659.25, 783.99, 1046.5];

export interface MasterAudioBus {
  audioContext: AudioContext;
  destination: AudioNode;
}

class ArcadeAudioSynth {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private isMuted = false;
  private readonly lastPlayedAtMs = new Map<string, number>();

  public setMuted(isMuted: boolean): void {
    this.isMuted = isMuted;
    if (this.masterGain && this.audioContext) {
      this.masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.88, this.audioContext.currentTime, 0.02);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getMasterBus(): MasterAudioBus | null {
    const audioContext = this.ensureContext();

    if (!audioContext || !this.compressor) {
      return null;
    }

    return { audioContext, destination: this.compressor };
  }

  public shouldThrottleSfx(tag: string, nowMs = performance.now()): boolean {
    const prevMs = this.lastPlayedAtMs.get(tag) ?? -Infinity;

    if (nowMs - prevMs < SFX_DEBOUNCE_MS) {
      return true;
    }
    this.lastPlayedAtMs.set(tag, nowMs);

    return false;
  }

  private ensureContext(): AudioContext | null {
    if (this.isMuted || typeof window === 'undefined') {
      return null;
    }
    if (!this.audioContext) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioCtor) {
        return null;
      }
      const ctx = new AudioCtor();
      // 透過 DynamicsCompressorNode 總線防止混戰多音效疊加爆音
      const compressor = ctx.createDynamicsCompressor();

      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      const masterGain = ctx.createGain();

      masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.88, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.audioContext = ctx;
      this.compressor = compressor;
      this.masterGain = masterGain;
    }
    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume().catch(() => {
        /* 瀏覽器尚未取得互動手勢時忽略 */
      });
    }

    return this.audioContext;
  }

  public playHit(isHeavy: boolean): void {
    const tag = isHeavy ? 'hit_heavy' : 'hit_light';

    if (this.shouldThrottleSfx(tag)) {
      return;
    }
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }

    const now = bus.audioContext.currentTime;
    const osc = bus.audioContext.createOscillator();
    const gain = bus.audioContext.createGain();
    const rampDuration = isHeavy ? 0.14 : 0.08;
    const stopDuration = isHeavy ? 0.16 : 0.1;

    osc.type = isHeavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isHeavy ? 185 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(isHeavy ? 42 : 75, now + rampDuration);

    gain.gain.setValueAtTime(isHeavy ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + rampDuration + 0.01);

    osc.connect(gain);
    gain.connect(bus.destination);
    osc.start(now);
    osc.stop(now + stopDuration);
  }

  public playBlock(): void {
    if (this.shouldThrottleSfx('block')) {
      return;
    }
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }
    const now = bus.audioContext.currentTime;
    const osc = bus.audioContext.createOscillator();
    const gain = bus.audioContext.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(bus.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playJump(): void {
    if (this.shouldThrottleSfx('jump')) {
      return;
    }
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }
    const now = bus.audioContext.currentTime;
    const osc = bus.audioContext.createOscillator();
    const gain = bus.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(bus.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSpecial(element: ElementAudioKind): void {
    if (this.shouldThrottleSfx(`special_${element}`)) {
      return;
    }
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }
    const now = bus.audioContext.currentTime;
    const osc = bus.audioContext.createOscillator();
    const gain = bus.audioContext.createGain();

    const [startFreq, endFreq, waveType] = SPECIAL_FREQ_MAP[element];

    osc.type = waveType;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.24);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(bus.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playPickup(): void {
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }
    const now = bus.audioContext.currentTime;

    PICKUP_NOTES.forEach((freq, idx) => {
      const osc = bus.audioContext.createOscillator();
      const gain = bus.audioContext.createGain();

      osc.type = 'triangle';
      const startAt = now + idx * 0.045;

      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.1, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.09);
      osc.connect(gain);
      gain.connect(bus.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.1);
    });
  }

  public playVictoryFanfare(): void {
    const bus = this.getMasterBus();

    if (!bus) {
      return;
    }
    const now = bus.audioContext.currentTime;

    VICTORY_NOTES.forEach((freq, idx) => {
      const osc = bus.audioContext.createOscillator();
      const gain = bus.audioContext.createGain();

      osc.type = 'triangle';
      const startAt = now + idx * 0.09;

      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.12, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.25);
      osc.connect(gain);
      gain.connect(bus.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.26);
    });
  }
}

export const arcadeAudio = new ArcadeAudioSynth();
