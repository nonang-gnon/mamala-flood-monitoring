import { WarningClass } from "./types";

export interface SirenSchedule {
  onSec: number;
  offSec: number;
  cycles: number;
  totalSec: number;
  baseHz: number;
  peakHz: number;
  label: string;
}

export const SIREN_SCHEDULES: Record<
  Exclude<WarningClass, "Normal">,
  SirenSchedule
> = {
  Yellow: {
    onSec: 2,
    offSec: 3,
    cycles: 6,
    totalSec: 30,
    baseHz: 620,
    peakHz: 780,
    label: "2s ON / 3s OFF ×6",
  },
  Orange: {
    onSec: 4,
    offSec: 2,
    cycles: 5,
    totalSec: 30,
    baseHz: 700,
    peakHz: 960,
    label: "4s ON / 2s OFF ×5",
  },
  Red: {
    onSec: 8,
    offSec: 2,
    cycles: 3,
    totalSec: 30,
    baseHz: 780,
    peakHz: 1180,
    label: "8s ON / 2s OFF ×3",
  },
  OUT_OF_RANGE_HIGH: {
    onSec: 8,
    offSec: 2,
    cycles: 3,
    totalSec: 30,
    baseHz: 780,
    peakHz: 1180,
    label: "8s ON / 2s OFF ×3 (Latch)",
  },
};

export interface SirenPhase {
  isOn: boolean;
  elapsedSec: number;
  totalSec: number;
  cycleIndex: number;
  progressPct: number;
}

export function getSirenPhaseAt(
  warningClass: WarningClass,
  elapsedSec: number
): SirenPhase {
  if (warningClass === "Normal") {
    return {
      isOn: false,
      elapsedSec: 0,
      totalSec: 30,
      cycleIndex: 0,
      progressPct: 0,
    };
  }

  const schedule = SIREN_SCHEDULES[warningClass];
  const clamped = Math.max(0, Math.min(schedule.totalSec, elapsedSec));
  const cycleLen = schedule.onSec + schedule.offSec;
  const cycleIndex = Math.min(
    schedule.cycles - 1,
    Math.floor(clamped / cycleLen)
  );
  const posInCycle = clamped % cycleLen;
  const isOn = clamped < schedule.totalSec && posInCycle < schedule.onSec;

  return {
    isOn,
    elapsedSec: clamped,
    totalSec: schedule.totalSec,
    cycleIndex,
    progressPct: (clamped / schedule.totalSec) * 100,
  };
}

/**
 * Browser Web Audio API horn-siren synthesizer.
 * Uses a dual-oscillator sawtooth/triangle blend through a low-pass filter
 * with a gentle LFO sweep and 40 ms attack/release envelopes to avoid clicks.
 */
export class SirenAudioController {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private isPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setTone(active: boolean, warningClass: WarningClass | null): void {
    if (typeof window === "undefined") return;
    if (!active || !warningClass || warningClass === "Normal") {
      this.stop();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const schedule = SIREN_SCHEDULES[warningClass];
    const now = ctx.currentTime;

    if (!this.isPlaying) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.4, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.14, now + 0.045);

      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(schedule.baseHz, now);

      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(schedule.baseHz * 0.5, now);

      // Subtle pitch sweep during horn ON phase
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(1.8, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime((schedule.peakHz - schedule.baseHz) * 0.45, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      this.gain = masterGain;
      this.oscPrimary = osc1;
      this.oscSub = osc2;
      this.lfo = lfo;
      this.lfoGain = lfoGain;
      this.isPlaying = true;
    } else if (this.oscPrimary && this.oscSub && this.lfoGain) {
      this.oscPrimary.frequency.setTargetAtTime(schedule.baseHz, now, 0.05);
      this.oscSub.frequency.setTargetAtTime(schedule.baseHz * 0.5, now, 0.05);
      this.lfoGain.gain.setTargetAtTime(
        (schedule.peakHz - schedule.baseHz) * 0.45,
        now,
        0.05
      );
    }
  }

  public stop(): void {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const gain = this.gain;
    const osc1 = this.oscPrimary;
    const osc2 = this.oscSub;
    const lfo = this.lfo;

    this.isPlaying = false;
    this.gain = null;
    this.oscPrimary = null;
    this.oscSub = null;
    this.lfo = null;
    this.lfoGain = null;

    if (gain) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    }

    setTimeout(() => {
      try {
        osc1?.stop();
        osc2?.stop();
        lfo?.stop();
        osc1?.disconnect();
        osc2?.disconnect();
        lfo?.disconnect();
        gain?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }, 65);
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
