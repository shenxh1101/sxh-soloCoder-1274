import { AudioEngine } from './AudioEngine';

type ScheduleCallback = (beatTime: number, audioTime: number) => void;

export class Scheduler {
  private static instance: Scheduler | null = null;
  private audioCtx: AudioContext;
  private scheduleInterval = 0.025;
  private lookahead = 0.1;
  private bpm: number;
  private currentBeat: number = 0;
  private nextBeatTime: number = 0;
  private timerId: number | null = null;
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private startTime: number = 0;
  private pausedBeat: number = 0;
  private callbacks: Set<ScheduleCallback> = new Set();
  private scheduledBeats: Set<number> = new Set();

  private constructor(bpm: number = 120) {
    this.audioCtx = AudioEngine.getInstance().ctx;
    this.bpm = bpm;
  }

  static getInstance(bpm?: number): Scheduler {
    if (!Scheduler.instance) {
      Scheduler.instance = new Scheduler(bpm);
    } else if (bpm !== undefined) {
      Scheduler.instance.setBpm(bpm);
    }
    return Scheduler.instance;
  }

  setBpm(bpm: number): void {
    this.bpm = bpm;
  }

  getBpm(): number {
    return this.bpm;
  }

  getCurrentBeat(): number {
    if (this.isRunning && !this.isPaused) {
      const elapsed = this.audioCtx.currentTime - this.startTime;
      return this.pausedBeat + (elapsed * this.bpm) / 60;
    }
    return this.pausedBeat;
  }

  beatToTime(beat: number): number {
    const beatDuration = 60 / this.bpm;
    return this.startTime + (beat - this.pausedBeat) * beatDuration;
  }

  timeToBeat(time: number): number {
    const beatDuration = 60 / this.bpm;
    return this.pausedBeat + (time - this.startTime) / beatDuration;
  }

  start(): void {
    if (this.isRunning && !this.isPaused) return;

    this.startTime = this.audioCtx.currentTime;
    this.isRunning = true;
    this.isPaused = false;
    this.nextBeatTime = this.startTime;
    this.currentBeat = this.pausedBeat;
    this.scheduledBeats.clear();

    this.timerId = window.setInterval(() => this.scan(), this.scheduleInterval * 1000);
  }

  stop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isRunning = false;
    this.isPaused = false;
    this.pausedBeat = 0;
    this.currentBeat = 0;
    this.scheduledBeats.clear();
  }

  pause(): void {
    if (!this.isRunning || this.isPaused) return;

    this.pausedBeat = this.getCurrentBeat();
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isPaused = true;
    this.scheduledBeats.clear();
  }

  schedule(callback: ScheduleCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  private scan(): void {
    const horizon = this.audioCtx.currentTime + this.lookahead;
    const beatDuration = 60 / this.bpm;
    const sixteenthDuration = beatDuration / 4;

    while (this.nextBeatTime < horizon) {
      const beatTime = this.pausedBeat + (this.nextBeatTime - this.startTime) / beatDuration;
      const roundedBeat = Math.round(beatTime * 16) / 16;

      if (!this.scheduledBeats.has(roundedBeat)) {
        this.scheduledBeats.add(roundedBeat);
        for (const cb of this.callbacks) {
          cb(roundedBeat, this.nextBeatTime);
        }
      }

      this.currentBeat = roundedBeat;
      this.nextBeatTime += sixteenthDuration;
    }
  }
}
