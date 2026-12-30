import { arcadeAudio } from '@/engine/core/audioSynth';

export type BgmTrackMode = 'silent' | 'menu' | 'battle';

// D 小調東方五聲音階（D4, F4, G4, A4, C5, D5, F5）
const MENU_MELODY_HZ = [293.66, 0, 349.23, 392.0, 440.0, 0, 392.0, 349.23, 523.25, 0, 440.0, 392.0, 349.23, 0, 293.66, 0];
const MENU_BASS_HZ = [146.83, 0, 0, 0, 174.61, 0, 0, 0, 196.0, 0, 0, 0, 146.83, 0, 130.81, 0];

const BATTLE_MELODY_HZ = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 440.0, 587.33, 523.25, 440.0, 392.0, 349.23, 392.0, 440.0, 293.66];
const BATTLE_BASS_HZ = [146.83, 146.83, 0, 146.83, 174.61, 0, 196.0, 0, 146.83, 146.83, 0, 174.61, 196.0, 0, 130.81, 146.83];

const MENU_STEP_MS = 285;
const BATTLE_STEP_MS = 195;

class ArcadeBgmSynth {
  private trackMode: BgmTrackMode = 'silent';
  private timerId: number | null = null;
  private stepIndex = 0;
  private hasUserGesture = false;
  private isPausedByVisibility = false;

  public bindGestureUnlock(): () => void {
    if (typeof window === 'undefined') {
      return () => undefined;
    }

    const handleGesture = (): void => {
      if (this.hasUserGesture) {
        return;
      }
      this.hasUserGesture = true;
      this.syncScheduler();
    };

    const handleVisibility = (): void => {
      this.isPausedByVisibility = document.hidden;
      this.syncScheduler();
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      document.removeEventListener('visibilitychange', handleVisibility);
      this.stopTimer();
    };
  }

  public setTrack(mode: BgmTrackMode): void {
    if (this.trackMode === mode) {
      return;
    }
    this.trackMode = mode;
    this.stepIndex = 0;
    this.syncScheduler();
  }

  public syncPlaybackState(): void {
    this.syncScheduler();
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private syncScheduler(): void {
    this.stopTimer();
    if (
      typeof window === 'undefined' ||
      !this.hasUserGesture ||
      this.isPausedByVisibility ||
      this.trackMode === 'silent' ||
      arcadeAudio.getMuted()
    ) {
      return;
    }

    const stepMs = this.trackMode === 'battle' ? BATTLE_STEP_MS : MENU_STEP_MS;

    this.playStep();
    this.timerId = window.setInterval(() => {
      this.playStep();
    }, stepMs);
  }

  private playLeadNote(
    audioContext: AudioContext,
    destination: AudioNode,
    leadFreq: number,
    now: number,
    isBattle: boolean,
  ): void {
    const leadOsc = audioContext.createOscillator();
    const leadGain = audioContext.createGain();
    const peakGain = isBattle ? 0.048 : 0.036;
    const noteLen = isBattle ? 0.16 : 0.25;

    leadOsc.type = isBattle ? 'triangle' : 'sine';
    leadOsc.frequency.setValueAtTime(leadFreq, now);
    leadGain.gain.setValueAtTime(0.0008, now);
    leadGain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    leadGain.gain.exponentialRampToValueAtTime(0.0008, now + noteLen);
    leadOsc.connect(leadGain);
    leadGain.connect(destination);
    leadOsc.start(now);
    leadOsc.stop(now + noteLen + 0.01);
  }

  private playBassNote(
    audioContext: AudioContext,
    destination: AudioNode,
    bassFreq: number,
    now: number,
    isBattle: boolean,
    idx: number,
  ): void {
    const bassOsc = audioContext.createOscillator();
    const bassGain = audioContext.createGain();
    const bassPeak = isBattle ? 0.07 : 0.042;

    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(bassFreq, now);
    if (isBattle && idx % 4 === 0) {
      bassOsc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    }
    bassGain.gain.setValueAtTime(bassPeak, now);
    bassGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    bassOsc.connect(bassGain);
    bassGain.connect(destination);
    bassOsc.start(now);
    bassOsc.stop(now + 0.2);
  }

  private playStep(): void {
    if (arcadeAudio.getMuted() || this.isPausedByVisibility || this.trackMode === 'silent') {
      this.stopTimer();

      return;
    }

    const bus = arcadeAudio.getMasterBus();

    if (!bus) {
      return;
    }

    const isBattle = this.trackMode === 'battle';
    const melody = isBattle ? BATTLE_MELODY_HZ : MENU_MELODY_HZ;
    const bass = isBattle ? BATTLE_BASS_HZ : MENU_BASS_HZ;
    const idx = this.stepIndex % melody.length;

    this.stepIndex += 1;

    const now = bus.audioContext.currentTime;
    const leadFreq = melody[idx] ?? 0;
    const bassFreq = bass[idx] ?? 0;

    if (leadFreq > 0) {
      this.playLeadNote(bus.audioContext, bus.destination, leadFreq, now, isBattle);
    }
    if (bassFreq > 0) {
      this.playBassNote(bus.audioContext, bus.destination, bassFreq, now, isBattle, idx);
    }
  }
}

export const arcadeBgm = new ArcadeBgmSynth();
