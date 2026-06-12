import { AudioEngine } from '../AudioEngine';

export type DrumType = 'KICK' | 'SNARE' | 'HAT_CLOSED' | 'HAT_OPEN' | 'TOM1' | 'TOM2' | 'CLAP' | 'RIDE';

interface DrumParams {
  volume: number;
  pitch: number;
}

export class DrumSynth {
  private ctx: AudioContext;
  public readonly output: GainNode;

  private params: Map<DrumType, DrumParams> = new Map([
    ['KICK', { volume: 0.9, pitch: 1 }],
    ['SNARE', { volume: 0.7, pitch: 1 }],
    ['HAT_CLOSED', { volume: 0.4, pitch: 1 }],
    ['HAT_OPEN', { volume: 0.5, pitch: 1 }],
    ['TOM1', { volume: 0.6, pitch: 1 }],
    ['TOM2', { volume: 0.6, pitch: 1 }],
    ['CLAP', { volume: 0.6, pitch: 1 }],
    ['RIDE', { volume: 0.5, pitch: 1 }],
  ]);

  constructor() {
    this.ctx = AudioEngine.getInstance().ctx;
    this.output = this.ctx.createGain();
    this.output.gain.value = 1;
  }

  setVolume(type: DrumType, volume: number): void {
    const p = this.params.get(type);
    if (p) p.volume = Math.max(0, Math.min(1, volume));
  }

  setPitch(type: DrumType, pitch: number): void {
    const p = this.params.get(type);
    if (p) p.pitch = pitch;
  }

  private createNoiseBuffer(duration: number): AudioBuffer {
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * duration, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  triggerDrum(type: DrumType, velocity: number, when: number): void {
    const params = this.params.get(type);
    if (!params) return;
    const vel = Math.max(0, Math.min(1, velocity)) * params.volume;
    const pitch = params.pitch;

    switch (type) {
      case 'KICK':
        this.triggerKick(vel, pitch, when);
        break;
      case 'SNARE':
        this.triggerSnare(vel, pitch, when);
        break;
      case 'HAT_CLOSED':
        this.triggerHat(vel, pitch, when, true);
        break;
      case 'HAT_OPEN':
        this.triggerHat(vel, pitch, when, false);
        break;
      case 'TOM1':
        this.triggerTom(vel, pitch, when, 200, 80, 0.4);
        break;
      case 'TOM2':
        this.triggerTom(vel, pitch, when, 140, 50, 0.6);
        break;
      case 'CLAP':
        this.triggerClap(vel, pitch, when);
        break;
      case 'RIDE':
        this.triggerRide(vel, pitch, when);
        break;
    }
  }

  private triggerKick(velocity: number, pitch: number, when: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 * pitch, when);
    osc.frequency.exponentialRampToValueAtTime(50 * pitch, when + 0.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(velocity, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.5);

    osc.connect(gain);
    gain.connect(this.output);
    osc.start(when);
    osc.stop(when + 0.55);
  }

  private triggerSnare(velocity: number, pitch: number, when: number): void {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.3);

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1500 * pitch;
    noiseFilter.Q.value = 0.8;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0, when);
    noiseGain.gain.linearRampToValueAtTime(velocity * 0.6, when + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, when + 0.2);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200 * pitch, when);
    osc.frequency.exponentialRampToValueAtTime(100 * pitch, when + 0.1);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0, when);
    oscGain.gain.linearRampToValueAtTime(velocity * 0.5, when + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.001, when + 0.12);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.output);

    osc.connect(oscGain);
    oscGain.connect(this.output);

    noise.start(when);
    noise.stop(when + 0.25);
    osc.start(when);
    osc.stop(when + 0.15);
  }

  private triggerHat(velocity: number, pitch: number, when: number, closed: boolean): void {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(closed ? 0.1 : 0.5);

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 7000 * pitch;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 10000 * pitch;
    bandpass.Q.value = 1;

    const gain = this.ctx.createGain();
    const decay = closed ? 0.05 : 0.3;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(velocity, when + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, when + decay);

    noise.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.output);

    noise.start(when);
    noise.stop(when + decay + 0.05);
  }

  private triggerTom(velocity: number, pitch: number, when: number, startFreq: number, endFreq: number, decay: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq * pitch, when);
    osc.frequency.exponentialRampToValueAtTime(endFreq * pitch, when + decay);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(velocity, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, when + decay + 0.2);

    osc.connect(gain);
    gain.connect(this.output);
    osc.start(when);
    osc.stop(when + decay + 0.25);
  }

  private triggerClap(velocity: number, pitch: number, when: number): void {
    const times = [0, 0.01, 0.02, 0.035];
    times.forEach((offset, i) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(0.1);

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1500 * pitch;
      bandpass.Q.value = 1.2;

      const gain = this.ctx.createGain();
      const vol = i === times.length - 1 ? velocity : velocity * 0.5;
      gain.gain.setValueAtTime(0, when + offset);
      gain.gain.linearRampToValueAtTime(vol, when + offset + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.001, when + offset + (i === times.length - 1 ? 0.15 : 0.03));

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.output);

      noise.start(when + offset);
      noise.stop(when + offset + 0.2);
    });
  }

  private triggerRide(velocity: number, pitch: number, when: number): void {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(1.5);

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 5000 * pitch;
    bandpass.Q.value = 2;

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 3000 * pitch;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(velocity, when + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 1.2);

    noise.connect(bandpass);
    bandpass.connect(highpass);
    highpass.connect(gain);
    gain.connect(this.output);

    noise.start(when);
    noise.stop(when + 1.3);
  }
}
