/**
 * Audio synthesis & playback for server boot:
 * - Mechanical switch click
 * - Subdued fan spin sound
 * - Classic motherboard BIOS POST beep
 * - Authentic original Windows XP startup sound (/audio/winxp.mp3)
 */

class ServerSoundManager {
  private ctx: AudioContext | null = null;
  private winXpAudio: HTMLAudioElement | null = null;
  public enabled: boolean = true;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Preload audio assets on first user interaction
  init() {
    if (typeof window !== 'undefined' && !this.winXpAudio) {
      this.winXpAudio = new Audio('/audio/winxp.mp3');
      this.winXpAudio.preload = 'auto';
      this.winXpAudio.load();
    }
    this.getContext();
  }

  playPowerClick() {
    this.init();
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.06);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playFanSpool(durationSec: number = 2.0) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + durationSec);

    oscGain.gain.setValueAtTime(0.02, t);
    oscGain.gain.linearRampToValueAtTime(0.07, t + durationSec * 0.7);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + durationSec);
  }

  // Classic motherboard BIOS POST single beep
  playBiosBeep() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, t); // B5 note

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.setValueAtTime(0.25, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.2);
  }

  // Authentic Windows XP Startup Sound playback
  playWinXpStartup() {
    if (!this.enabled) return;
    try {
      if (!this.winXpAudio) {
        this.winXpAudio = new Audio('/audio/winxp.mp3');
      }
      this.winXpAudio.currentTime = 0;
      this.winXpAudio.volume = 0.95;
      const playPromise = this.winXpAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Audio playback waiting for gesture:', err);
        });
      }
    } catch (e) {
      console.warn('Failed to play Windows XP audio:', e);
    }
  }

  stopAll() {
    if (this.winXpAudio) {
      this.winXpAudio.pause();
      this.winXpAudio.currentTime = 0;
    }
  }
}

export const serverAudio = new ServerSoundManager();
